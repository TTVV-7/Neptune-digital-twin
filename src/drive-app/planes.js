import {
	AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide,
	Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Points, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lightsAt, planeKind, planeNow, planeWords, tailColour } from './feeds-rules.js';
import { seaLevelNow } from './sea.js';

// Live planes on the Earth (docs/world-drive.md, "Live planes and waves"), for supporters and the
// owner: the aircraft really flying near the car now, from ADS-B (adsb.lol's open data, through the
// Worker's GET /api/planes, live-feeds.js), each drawn where it is, at its real height and on its real
// track, flown on between the Worker's answers (every ASK s) as it was flying (feeds-rules.js's
// planeNow) and eased onto each new report. Each is a simple model of its kind (a light plane, a
// regional plane, an airliner, a wide-body, a helicopter: planeKind), its tail in its airline's colour,
// banked into its turns, with its lights: red and green at the wingtips, white at the tail, the red
// beacon flashing, the white strobes' double flash and, low and coming in, its landing lights. By
// day they're specks high up with contrails behind the ones cruising; at night their lights show from
// far off. The pause menu's "Live planes" switch turns them off; without the pass it shows a ⭐ and
// opens the pass's sheet.

// Asked again this often (s) while driving on the Earth; after nothing came back, AGAIN_EMPTY.
const ASK = 30;
const AGAIN_EMPTY = 5 * 60;
// A new report is eased onto over this long (s).
const BLEND = 3;
// An answer heard longer ago than this (s) is taken as this old (a clock that's off).
const MOST_AGE = 90;
// Planes further than this (m) aren't drawn, nor counted on the chip past NEAR.
const FAR = 90000;
const NEAR = 30000;
// Contrails behind planes higher than this (m), by day: this long at most (m).
const CONTRAIL_FROM = 7800;
const CONTRAIL_LONG = 9000;
// The lights: each one's size (m) and the least it's drawn (px) by day and at night.
const LIGHT_SIZE = 3;
const LIGHT_PX = [ 1.2, 3.2 ];
const RED = new Color( 1, 0.12, 0.08 );
const GREEN = new Color( 0.15, 1, 0.3 );
const WHITE = new Color( 1, 1, 1 );
const LANDING = new Color( 1, 0.95, 0.85 );
const MOST = 80;
const PER_PLANE = 8;
const STORAGE = 'world-drive.planes';
const TEST = import.meta.env?.DEV ? window.worldDrivePlanesTest ?? null : null;

const read = () => {

	try {

		return localStorage.getItem( STORAGE );

	} catch {

		return null;

	}

};
const write = value => {

	try {

		localStorage.setItem( STORAGE, value );

	} catch {

		// (Kept for this visit only.)

	}

};

// A kind's model: { body, tail } geometries, the nose along +z, up +y, the left wing +x; and its
// lights' places (m) in that frame: the wingtips, the tail, the beacon, the landing lights.
function model( { kind, length: L, span: S } ) {

	const parts = [];
	const tail = [];
	const add = ( geometry, list = parts ) => list.push( geometry.index ? geometry.toNonIndexed() : geometry );
	const sweep = ( geometry, back ) => {

		const p = geometry.attributes.position;
		for ( let i = 0; i < p.count; i ++ ) p.setZ( i, p.getZ( i ) - Math.abs( p.getX( i ) ) * back );
		return geometry;

	};
	if ( kind === 'heli' ) {

		const r = 1.3;
		add( new SphereGeometry( r, 12, 8 ).scale( 1, 1, 1.6 ) );
		add( new CylinderGeometry( 0.25, 0.4, L * 0.55, 6 ).rotateX( Math.PI / 2 ).translate( 0, 0.4, - L * 0.35 ) );
		add( new BoxGeometry( S, 0.06, 0.3 ).translate( 0, r + 0.4, 0 ) );
		add( new BoxGeometry( 0.3, 0.06, S ).translate( 0, r + 0.4, 0 ) );
		add( new BoxGeometry( 0.1, 1.6, 0.6 ).translate( 0, 0.9, - L * 0.6 ), tail );
		return { parts, tail, lights: { left: [ r, 0, 0 ], right: [ - r, 0, 0 ], back: [ 0, 0.5, - L * 0.62 ], top: [ 0, r + 0.2, 0 ], low: [ 0, - r, 0 ], nose: [ 0, - r * 0.6, r * 1.4 ] } };

	}

	const r = Math.max( 0.6, L * ( kind === 'heavy' || kind === 'jumbo' ? 0.05 : 0.045 ) );
	const body = L * 0.74;
	add( new CylinderGeometry( r, r, body, 12 ).rotateX( Math.PI / 2 ) );
	add( new SphereGeometry( r, 12, 8 ).scale( 1, 1, 2.2 ).translate( 0, 0, body / 2 ) );
	add( new ConeGeometry( r, L * 0.2, 12 ).rotateX( - Math.PI / 2 ).translate( 0, r * 0.3, - body / 2 - L * 0.1 ) );
	const high = kind === 'light' ? r * 0.9 : - r * 0.4;
	const back = kind === 'light' ? 0 : kind === 'small' ? 0.12 : 0.55;
	add( sweep( new BoxGeometry( S, Math.max( 0.12, L * 0.008 ), L * ( kind === 'light' ? 0.17 : 0.15 ) ).translate( 0, high, kind === 'light' ? L * 0.1 : 0 ), back ) );
	add( sweep( new BoxGeometry( S * 0.36, 0.15, L * 0.08 ).translate( 0, r * 0.4, - body / 2 - L * 0.08 ), back * 0.8 ) );
	// The fin, swept back as it rises: the airline's colour.
	const fin = new BoxGeometry( Math.max( 0.12, L * 0.006 ), L * 0.17, L * 0.12 );
	const p = fin.attributes.position;
	for ( let i = 0; i < p.count; i ++ ) p.setZ( i, p.getZ( i ) - ( p.getY( i ) + L * 0.085 ) * 0.6 );
	add( fin.translate( 0, r + L * 0.085, - body / 2 - L * 0.04 ), tail );
	// Engines: two under the wings (four on a jumbo), or one on each wing of a regional's.
	if ( kind !== 'light' ) {

		const out = kind === 'jumbo' ? [ 0.2, 0.36 ] : [ 0.2 ];
		for ( const x of out ) {

			for ( const side of [ 1, - 1 ] ) {

				const er = kind === 'small' ? r * 0.35 : r * 0.42;
				add( new CylinderGeometry( er, er * 0.85, L * 0.11, 10 ).rotateX( Math.PI / 2 ).translate( side * S * x, high - er * ( kind === 'small' ? 0 : 1.1 ), L * 0.06 - S * x * back * 0.9 ) );

			}

		}

	}

	const tipZ = - S / 2 * back;
	return {
		parts, tail,
		lights: { left: [ S / 2, high, tipZ ], right: [ - S / 2, high, tipZ ], back: [ 0, r * 0.3, - body / 2 - L * 0.2 ], top: [ 0, r, 0 ], low: [ 0, - r, 0 ], nose: [ 0, - r * 0.5, body / 2 ] },
	};

}

const KINDS = { light: [ 'A1', '' ], small: [ 'A2', '' ], jet: [ 'A3', '' ], heavy: [ 'A5', '' ], jumbo: [ 'A5', 'B744' ], heli: [ 'A7', '' ] };

// The contrail's fade along it: thick by the plane, gone at its far end.
function trailFade() {

	const canvas = Object.assign( document.createElement( 'canvas' ), { width: 4, height: 64 } );
	const context = canvas.getContext( '2d' );
	const gradient = context.createLinearGradient( 0, 0, 0, 64 );
	gradient.addColorStop( 0, '#000' );
	gradient.addColorStop( 0.04, '#bbb' );
	gradient.addColorStop( 0.3, '#888' );
	gradient.addColorStop( 1, '#000' );
	context.fillStyle = gradient;
	context.fillRect( 0, 0, 4, 64 );
	return new CanvasTexture( canvas );

}

// scene; earth: the Earth's group (its frame, the ellipsoid's); ellipsoid: the globe's; camera;
// lights ({ sun, hemisphere }); daylight: daylight.js's; supporter: supporter.js's handle (who's
// signed in); pause: the pause menu (its switch and ⭐); chip: the chip's element, or null; openPass():
// the pass's sheet.
export function createPlanes( { scene, earth, ellipsoid, camera, daylight, supporter, pause, chip = null, openPass } ) {

	const box = pause.querySelector( '.planes-toggle' );
	const star = pause.querySelector( '.planes-star' );
	const allowed = () => !! ( TEST?.supporter || supporter?.me?.supporter || supporter?.me?.signedIn );
	const hasPass = () => !! ( TEST?.supporter || supporter?.me?.supporter );
	let wanted = read() !== 'off';
	if ( box ) {

		box.checked = wanted;
		box.addEventListener( 'change', () => {

			if ( box.checked && ! allowed() ) {

				box.checked = false;
				openPass?.();
				return;

			}

			wanted = box.checked;
			write( wanted ? 'on' : 'off' );

		} );

	}

	const group = new Group();
	group.name = 'live-planes';
	const bodyMaterial = new MeshStandardMaterial( { color: 0xf4f5f7, roughness: 0.45, metalness: 0.25 } );
	const tails = new Map();
	const tailMaterial = colour => {

		if ( ! tails.has( colour ) ) tails.set( colour, new MeshStandardMaterial( { color: colour, roughness: 0.5, metalness: 0.2 } ) );
		return tails.get( colour );

	};
	const shapes = Object.fromEntries( Object.entries( KINDS ).map( ( [ kind, [ category, type ] ] ) => {

		const spec = planeKind( category, type );
		const made = model( spec );
		return [ kind, { body: mergeGeometries( made.parts ), tail: mergeGeometries( made.tail ), lights: made.lights, spec } ];

	} ) );
	const trailGeometry = new CylinderGeometry( 1, 1, 1, 8, 1, true ).translate( 0, 0.5, 0 );
	const trailMaterial = new MeshBasicMaterial( { color: 0xffffff, transparent: true, opacity: 0.55, alphaMap: trailFade(), depthWrite: false, side: DoubleSide } );

	// The lights, all of them in one set of points.
	const lightPositions = new Float32Array( MOST * PER_PLANE * 3 );
	const lightColours = new Float32Array( MOST * PER_PLANE * 3 );
	const lightSizes = new Float32Array( MOST * PER_PLANE );
	const lightGeometry = new BufferGeometry();
	lightGeometry.setAttribute( 'position', new BufferAttribute( lightPositions, 3 ) );
	lightGeometry.setAttribute( 'colour', new BufferAttribute( lightColours, 3 ) );
	lightGeometry.setAttribute( 'size', new BufferAttribute( lightSizes, 1 ) );
	const lightMaterial = new ShaderMaterial( {
		uniforms: { scale: { value: 1 }, least: { value: 2 } },
		vertexShader: `
			attribute vec3 colour;
			attribute float size;
			uniform float scale;
			uniform float least;
			varying vec3 vColour;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vColour = colour;
				vec4 mv = modelViewMatrix * vec4( position, 1.0 );
				gl_Position = projectionMatrix * mv;
				gl_PointSize = size > 0.0 ? max( least, size * scale / - mv.z ) : 0.0;
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			varying vec3 vColour;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				float d = length( gl_PointCoord - 0.5 ) * 2.0;
				float a = exp( - d * d * 4.0 ) + 0.5 * exp( - d * d * 40.0 );
				if ( a < 0.01 ) discard;
				gl_FragColor = vec4( vColour * a, 1.0 );
			}`,
		transparent: true, depthWrite: false, blending: AdditiveBlending,
	} );
	const lightPoints = new Points( lightGeometry, lightMaterial );
	lightPoints.frustumCulled = false;
	lightPoints.name = 'plane-lights';
	group.add( lightPoints );

	// Each plane heard: hex → { row, heard (s, this page's clock), before: { row, heard } | null (the
	// report before, eased from), seed, kind, mesh, trail }.
	const planes = new Map();
	let clock = 0;
	let nextAsk = 0;
	let asking = false;
	let shownCount = 0;

	async function ask( car ) {

		asking = true;
		let rows = null;
		let age = 0;
		try {

			const res = TEST?.answer ? { status: 200, json: async () => TEST.answer( car ) } : await fetch( `/api/planes?lat=${ car.lat.toFixed( 3 ) }&lon=${ car.lon.toFixed( 3 ) }`, { credentials: 'same-origin' } );
			const answer = res.status === 200 ? await res.json() : null;
			rows = answer?.planes ?? null;
			// (The Worker's answer can be one it heard up to half a minute ago and kept: how long
			// ago, so that its planes are flown on from then, not put back to where they were.)
			if ( Number.isFinite( answer?.at ) ) age = MathUtils.clamp( ( Date.now() - answer.at ) / 1000, 0, MOST_AGE );

		} catch {

			rows = null;

		}

		asking = false;
		nextAsk = clock + ( rows ? ASK : AGAIN_EMPTY );
		take( rows ?? [], clock - age );

	}

	// The planes heard at `heard` (this page's clock).
	function take( rows, heard ) {

		const seen = new Set();
		for ( const row of rows.slice( 0, MOST ) ) {

			const hex = row[ 0 ];
			if ( ! hex ) continue;
			seen.add( hex );
			let plane = planes.get( hex );
			if ( ! plane ) {

				const kind = planeKind( row[ 3 ], row[ 2 ] ).kind;
				const shape = shapes[ kind ];
				const mesh = new Group();
				mesh.add( new Mesh( shape.body, bodyMaterial ), new Mesh( shape.tail, tailMaterial( tailColour( row[ 1 ] ) ) ) );
				mesh.matrixAutoUpdate = false;
				const trail = new Mesh( trailGeometry, trailMaterial );
				trail.matrixAutoUpdate = false;
				trail.visible = false;
				group.add( mesh, trail );
				let seed = 0;
				for ( const c of hex ) seed = ( seed * 33 + c.charCodeAt( 0 ) ) % 997;
				plane = { row, heard, before: null, seed: seed / 997, kind, mesh, trail };
				planes.set( hex, plane );

			} else if ( row.join() !== plane.row.join() ) {

				// (The same report again, kept by the Worker, changes nothing.)
				plane.before = { row: plane.row, heard: plane.heard };
				plane.row = row;
				plane.heard = heard;
				plane.changed = clock;

			}

		}

		for ( const [ hex, plane ] of planes ) {

			if ( seen.has( hex ) ) continue;
			group.remove( plane.mesh, plane.trail );
			planes.delete( hex );

		}

	}

	function clear() {

		take( [] );

	}

	const _p = new Vector3();
	const _n = new Vector3();
	const _u = new Vector3();
	const _f = new Vector3();
	const _x = new Vector3();
	const _y = new Vector3();
	const _m = new Matrix4();
	const _cam = new Vector3();
	const _light = new Vector3();
	const RAD = MathUtils.DEG2RAD;

	// Where `plane` is now: its place (planeNow's), eased from the report before's for BLEND s after
// a new one.
	function placeOf( plane ) {

		const geoid = seaLevelNow( plane.row[ 4 ], plane.row[ 5 ] );
		const now = planeNow( plane.row, clock - plane.heard, { geoid } );
		if ( ! plane.before || clock - plane.changed >= BLEND ) return now;
		const was = planeNow( plane.before.row, clock - plane.before.heard, { geoid } );
		const e = MathUtils.smoothstep( clock - plane.changed, 0, BLEND );
		let turn = now.track - was.track;
		turn -= Math.round( turn / 360 ) * 360;
		return {
			lat: MathUtils.lerp( was.lat, now.lat, e ), lon: MathUtils.lerp( was.lon, now.lon, e ), height: MathUtils.lerp( was.height, now.height, e ),
			track: was.track + turn * e, speed: MathUtils.lerp( was.speed, now.speed, e ), climb: MathUtils.lerp( was.climb, now.climb, e ),
		};

	}

	return {

		group,

		// Every frame. dt (s); car: { lat, lon } while driving on the Earth (paused too), else null.
		update( dt, { car } ) {

			clock += dt;
			if ( star ) star.hidden = hasPass();
			const on = !! car && wanted && allowed();
			if ( ! on ) {

				if ( group.parent ) group.removeFromParent();
				if ( planes.size && ! car ) clear();
				if ( chip && ! chip.hidden ) chip.hidden = true;
				return;

			}

			if ( ! group.parent ) scene.add( group );
			if ( ! asking && clock >= nextAsk ) ask( car );

			const { day, on: timeOfDay } = daylight.sun;
			const light = timeOfDay ? day : 1;
			earth.updateMatrixWorld();
			camera.getWorldPosition( _cam );
			// px per metre at 1 m off (for the lights' sizes).
			lightMaterial.uniforms.scale.value = window.innerHeight / 2 / Math.tan( camera.fov * RAD / 2 ) * ( window.devicePixelRatio || 1 );
			lightMaterial.uniforms.least.value = MathUtils.lerp( LIGHT_PX[ 1 ], LIGHT_PX[ 0 ], light ) * ( window.devicePixelRatio || 1 );
			let n = 0;
			let near = 0;
			for ( const plane of planes.values() ) {

				const at = placeOf( plane );
				const lat = at.lat * RAD;
				const lon = at.lon * RAD;
				ellipsoid.getCartographicToPosition( lat, lon, at.height, _p );
				ellipsoid.getCartographicToPosition( lat + 1e-5, lon, at.height, _n );
				ellipsoid.getCartographicToPosition( lat, lon, at.height + 1, _u );
				_p.applyMatrix4( earth.matrixWorld );
				_n.applyMatrix4( earth.matrixWorld ).sub( _p ).normalize();
				_u.applyMatrix4( earth.matrixWorld ).sub( _p ).normalize();
				const far = _p.distanceTo( _cam );
				const shown = far < FAR;
				plane.mesh.visible = shown;
				if ( ! shown ) {

					plane.trail.visible = false;
					continue;

				}

				if ( far < NEAR ) near ++;
				// Its frame: ahead along its track (pitched by its climb), up, and its left; banked into
				// a turn (as a coordinated turn's: tan bank = v ω / g).
				const east = _x.crossVectors( _n, _u ).normalize();
				_f.copy( _n ).multiplyScalar( Math.cos( at.track * RAD ) ).addScaledVector( east, Math.sin( at.track * RAD ) );
				const pitch = Math.atan2( at.climb, Math.max( 30, at.speed ) );
				_f.multiplyScalar( Math.cos( pitch ) ).addScaledVector( _u, Math.sin( pitch ) ).normalize();
				const turning = MathUtils.clamp( plane.row[ 11 ] ?? 0, - 3, 3 ) * RAD;
				const bank = MathUtils.clamp( Math.atan( at.speed * turning / 9.81 ), - 0.5, 0.5 );
				const left = _x.crossVectors( _u, _f ).normalize();
				const up = _y.crossVectors( _f, left ).normalize();
				// (Banked: the left wing up in a right turn, the right wing up in a left one.)
				const [ c, s ] = [ Math.cos( bank ), Math.sin( bank ) ];
				const L2 = left.clone().multiplyScalar( c ).addScaledVector( up, s );
				const U2 = up.clone().multiplyScalar( c ).addScaledVector( left, - s );
				_m.makeBasis( L2, U2, _f ).setPosition( _p );
				plane.mesh.matrix.copy( _m );
				plane.mesh.matrixWorldNeedsUpdate = true;

				// A contrail behind a high plane by day.
				const trail = at.height > CONTRAIL_FROM && light > 0.25 && far > 1500;
				plane.trail.visible = trail;
				if ( trail ) {

					const { length } = shapes[ plane.kind ].spec;
					const long = Math.min( CONTRAIL_LONG, at.speed * 45 );
					const wide = length * 0.12;
					// Its y along the way behind the plane, from its tail.
					_x.copy( _f ).negate();
					const side = _y.crossVectors( _x, U2 ).normalize();
					const top = _light.crossVectors( side, _x ).normalize();
					plane.trail.matrix.makeBasis( side.multiplyScalar( wide ), _x.clone(), top.multiplyScalar( wide ) );
					plane.trail.matrix.scale( new Vector3( 1, long, 1 ) );
					plane.trail.matrix.setPosition( _p.clone().addScaledVector( _f, - length * 0.6 ) );
					plane.trail.matrixWorldNeedsUpdate = true;
					trailMaterial.opacity = 0.55 * MathUtils.smoothstep( light, 0.25, 0.6 );

				}

				// Its lights.
				if ( n + PER_PLANE > MOST * PER_PLANE ) continue;
				const flashes = lightsAt( clock, plane.seed, { height: at.height - seaLevelNow( at.lat, at.lon ), climb: at.climb } );
				const spots = shapes[ plane.kind ].lights;
				// By day the steady lights are faint; the flashes and landing lights always show.
				const steady = MathUtils.lerp( 1.4, 0.35, light );
				const put = ( [ x, y, z ], colour, strength, size = LIGHT_SIZE ) => {

					_light.set( x, y, z ).applyMatrix4( _m );
					lightPositions.set( [ _light.x, _light.y, _light.z ], n * 3 );
					lightColours.set( [ colour.r * strength, colour.g * strength, colour.b * strength ], n * 3 );
					lightSizes[ n ] = strength > 0.001 ? size : 0;
					n ++;

				};
				put( spots.left, RED, steady );
				put( spots.right, GREEN, steady );
				put( spots.back, WHITE, steady * 0.8 );
				put( spots.top, RED, flashes.beacon * 1.8, LIGHT_SIZE * 1.3 );
				put( spots.low, RED, flashes.beacon * 1.8, LIGHT_SIZE * 1.3 );
				put( spots.left, WHITE, flashes.strobe * 3, LIGHT_SIZE * 2 );
				put( spots.right, WHITE, flashes.strobe * 3, LIGHT_SIZE * 2 );
				put( spots.nose, LANDING, flashes.landing * MathUtils.lerp( 3, 1.2, light ), LIGHT_SIZE * 3 );

			}

			lightSizes.fill( 0, n );
			lightGeometry.attributes.position.needsUpdate = true;
			lightGeometry.attributes.colour.needsUpdate = true;
			lightGeometry.attributes.size.needsUpdate = true;
			lightGeometry.setDrawRange( 0, n );
			shownCount = near;
			if ( chip ) {

				const words = planeWords( near );
				if ( chip.textContent !== words ) chip.textContent = words;
				chip.hidden = ! words;

			}

		},

		clear,

		// The planes drawn now (for tests): [ { hex, kind, position (scene) } ].
		get shown() {

			return [ ...planes.entries() ].filter( ( [ , p ] ) => p.mesh.visible ).map( ( [ hex, p ] ) => ( { hex, kind: p.kind, position: new Vector3().setFromMatrixPosition( p.mesh.matrix ) } ) );

		},
		get near() {

			return shownCount;

		},

	};

}
