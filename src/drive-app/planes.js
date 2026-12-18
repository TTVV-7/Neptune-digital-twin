import {
	AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide,
	Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Points, SRGBColorSpace, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flightName, lightsAt, liveryOf, planeKind, planeNow, planeWords } from './feeds-rules.js';
import { seaLevelNow } from './sea.js';
import { loadPlaneArt, planeArt } from './plane-art.js';
import { drawRatio } from './pixels.js';
import { madeUpPlanes } from './made-up-rules.js';

// Live planes on the Earth (docs/world-drive.md, "Live planes and waves"), for supporters and the
// owner: the aircraft really flying near the car now, from ADS-B (adsb.lol's open data, through the
// Worker's GET /api/planes, live-feeds.js), each drawn where it is, at its real height and on its real
// track, flown on between the Worker's answers (every ASK s) as it was flying (feeds-rules.js's
// planeNow) and eased onto each new report. Each is a simple model of its type (a light plane, a
// turboprop, a regional or business jet, an airliner, a wide-body, a jumbo, a helicopter: planeKind,
// sized as that type is), in its airline's colours (liveryOf), the nearest labelled with its flight
// and aircraft ("United 97", "Boeing 777-300ER"),
// banked into its turns, with its lights: red and green at the wingtips, white at the tail, the red
// beacon flashing, the white strobes' double flash and, low and coming in, its landing lights. By
// day they're specks high up with contrails behind the ones cruising; at night their lights show from
// far off. The pause menu's "Live planes" switch turns them off; without the pass it shows a ⭐ and
// opens the pass's sheet.
//
// When the Worker has no planes to give (adsb.lol turns its lookups away: since Dec 2026 it answers
// Cloudflare's shared addresses 429), the sky gets made-up flights instead, for the same players
// (made-up-rules.js's madeUpPlanes: airliners cruising over, regional planes lower down and the odd
// light plane, the same for everyone at the same time and place), drawn just as the live ones are;
// the live ones are asked for again every AGAIN_EMPTY s and take over once they come.

// Asked again this often (s) while driving on the Earth; after nothing came back, AGAIN_EMPTY.
const ASK = 30;
const AGAIN_EMPTY = 5 * 60;
// The made-up planes are worked out again this often (s).
const MADE_UP_EVERY = 5;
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
// Labels ("United 97 · Boeing 777-300ER") on the nearest LABELS planes within LABEL_FAR m, this tall
// near (a share of the screen's height, at a 60° view: small, so as not to hide the planes), and
// LABEL_FAR_SHARE of that at LABEL_FAR.
const LABELS = 4;
const LABEL_FAR = 12000;
const LABEL_SIZE = 0.09;
const LABEL_FAR_SHARE = 0.5;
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

// A plane's model (planeKind's spec: its kind, size and deck) in its livery (feeds-rules.js's
// liveryOf): one geometry, its colours in its vertices (so each plane is one draw), the nose along
// +z, up +y, the left wing +x; and its lights' places (m) in that frame: the wingtips, the tail,
// the beacon, the landing lights.
const GREY = 0xc3c7cd;
const DARK = 0x2a2d31;
export function planeModel( { kind, length: L, span: S, deck }, livery ) {

	const parts = [];
	// (Each part painted one colour; the fuselage's lower side the belly's.)
	const add = ( geometry, colour, split = null ) => {

		const g = geometry.index ? geometry.toNonIndexed() : geometry;
		const p = g.attributes.position;
		const colours = new Float32Array( p.count * 3 );
		const top = new Color( colour ), low = new Color( split?.colour ?? colour );
		for ( let i = 0; i < p.count; i ++ ) ( split && p.getY( i ) < split.below ? low : top ).toArray( colours, i * 3 );
		g.setAttribute( 'color', new BufferAttribute( colours, 3 ) );
		g.deleteAttribute( 'uv' );
		parts.push( g );

	};
	const sweep = ( geometry, back ) => {

		const p = geometry.attributes.position;
		for ( let i = 0; i < p.count; i ++ ) p.setZ( i, p.getZ( i ) - Math.abs( p.getX( i ) ) * back );
		return geometry;

	};
	const { body: hull, tail: fin, belly, stripe, engines } = livery;
	if ( kind === 'heli' ) {

		const r = 1.3;
		add( new SphereGeometry( r, 12, 8 ).scale( 1, 1, 1.6 ), hull );
		add( new CylinderGeometry( 0.25, 0.4, L * 0.55, 6 ).rotateX( Math.PI / 2 ).translate( 0, 0.4, - L * 0.35 ), hull );
		add( new BoxGeometry( S, 0.06, 0.3 ).translate( 0, r + 0.4, 0 ), DARK );
		add( new BoxGeometry( 0.3, 0.06, S ).translate( 0, r + 0.4, 0 ), DARK );
		add( new BoxGeometry( 0.1, 1.6, 0.6 ).translate( 0, 0.9, - L * 0.6 ), fin );
		return { geometry: mergeGeometries( parts ), lights: { left: [ r, 0, 0 ], right: [ - r, 0, 0 ], back: [ 0, 0.5, - L * 0.62 ], top: [ 0, r + 0.2, 0 ], low: [ 0, - r, 0 ], nose: [ 0, - r * 0.6, r * 1.4 ] } };

	}

	const wide = kind === 'heavy' || kind === 'jumbo';
	const r = Math.max( 0.6, L * ( wide ? 0.05 : kind === 'regional' ? 0.04 : 0.045 ) );
	const tall = deck === 'double' ? 1.3 : 1;
	const body = L * 0.74;
	const split = { below: - r * 0.3 * tall, colour: belly };
	add( new CylinderGeometry( r, r, body, 16 ).rotateX( Math.PI / 2 ).scale( 1, tall, 1 ), hull, split );
	add( new SphereGeometry( r, 16, 8 ).scale( 1, tall, 2.2 ).translate( 0, 0, body / 2 ), hull, split );
	add( new ConeGeometry( r, L * 0.2, 16 ).rotateX( - Math.PI / 2 ).scale( 1, tall, 1 ).translate( 0, r * 0.3, - body / 2 - L * 0.1 ), hull, split );
	// A 747's hump, over the front of the cabin.
	if ( deck === 'hump' ) add( new SphereGeometry( r * 0.8, 12, 8 ).scale( 1, 0.75, 4.2 ).translate( 0, r * 0.62, body * 0.3 ), hull );
	// The cheatline along each side, under the windows.
	if ( stripe !== null ) for ( const side of [ 1, - 1 ] ) add( new BoxGeometry( 0.05, r * 0.2 * tall, body * 0.92 ).translate( side * r * 1.01, r * 0.05 * tall, 0 ), stripe );
	const high = kind === 'light' || kind === 'small' ? r * 0.9 : - r * 0.4;
	const back = kind === 'light' ? 0 : kind === 'small' ? 0.06 : kind === 'regional' ? 0.35 : 0.55;
	const wingAt = kind === 'light' || kind === 'small' ? L * 0.08 : kind === 'regional' ? - L * 0.02 : 0;
	add( sweep( new BoxGeometry( S, Math.max( 0.12, L * 0.008 ), L * ( kind === 'light' ? 0.17 : kind === 'small' ? 0.1 : 0.15 ) ).translate( 0, high, wingAt ), back ), GREY );
	// The fin, swept back as it rises: the airline's colour. A T-tail's tailplane on top of it.
	const tTail = kind === 'small' || kind === 'regional';
	const finTall = L * ( tTail ? 0.2 : 0.17 );
	const finShape = new BoxGeometry( Math.max( 0.12, L * 0.006 ), finTall, L * 0.12 );
	const p = finShape.attributes.position;
	for ( let i = 0; i < p.count; i ++ ) p.setZ( i, p.getZ( i ) - ( p.getY( i ) + finTall / 2 ) * 0.6 );
	add( finShape.translate( 0, r * tall + finTall / 2, - body / 2 - L * 0.04 ), fin );
	const plane = tTail ? [ r * tall + finTall, - body / 2 - L * 0.04 - finTall * 0.6 ] : [ r * 0.4, - body / 2 - L * 0.08 ];
	add( sweep( new BoxGeometry( S * ( tTail ? 0.3 : 0.36 ), 0.15, L * 0.08 ).translate( 0, plane[ 0 ], plane[ 1 ] ), back * 0.8 ), tTail ? fin : GREY );
	if ( kind === 'regional' ) {

		// Two engines on the tail, either side of the fuselage.
		const er = r * 0.42;
		for ( const side of [ 1, - 1 ] ) add( new CylinderGeometry( er, er * 0.85, L * 0.14, 12 ).rotateX( Math.PI / 2 ).translate( side * ( r + er * 1.1 ), r * 0.35, - body * 0.36 ), engines );

	} else if ( kind === 'small' || kind === 'light' ) {

		// Props: a nacelle on each wing and its spinning disc (the light plane's on its nose).
		const discs = kind === 'light' ? [ [ 0, 0, body / 2 + r * 2.2 ] ] : [ 1, - 1 ].map( side => [ side * S * 0.2, high - r * 0.3, wingAt + L * 0.12 ] );
		for ( const [ x, y, z ] of discs ) {

			if ( kind === 'small' ) add( new CylinderGeometry( r * 0.32, r * 0.28, L * 0.17, 10 ).rotateX( Math.PI / 2 ).translate( x, y, z - L * 0.08 ), engines );
			add( new CylinderGeometry( L * ( kind === 'light' ? 0.11 : 0.12 ), L * ( kind === 'light' ? 0.11 : 0.12 ), 0.04, 20 ).rotateX( Math.PI / 2 ).translate( x, y, z + 0.1 ), DARK );

		}

	} else {

		// Engines under the wings: two (four on a jumbo).
		const out = kind === 'jumbo' ? [ 0.2, 0.36 ] : [ 0.2 ];
		const er = r * 0.42;
		for ( const x of out ) for ( const side of [ 1, - 1 ] ) add( new CylinderGeometry( er, er * 0.85, L * 0.11, 12 ).rotateX( Math.PI / 2 ).translate( side * S * x, high - er * 1.1, L * 0.06 - S * x * back * 0.9 ), engines );

	}

	const tipZ = wingAt - S / 2 * back;
	return {
		geometry: mergeGeometries( parts ),
		lights: { left: [ S / 2, high, tipZ ], right: [ - S / 2, high, tipZ ], back: [ 0, r * 0.3, - body / 2 - L * 0.2 ], top: [ 0, r * tall, 0 ], low: [ 0, - r * tall, 0 ], nose: [ 0, - r * 0.5, body / 2 ] },
	};

}

// A plane's label: its flight ("United 97") over its aircraft ("Boeing 777-300ER"), a dot in its
// tail's colour before them.
export function labelTexture( flight, aircraft, colour ) {

	const canvas = Object.assign( document.createElement( 'canvas' ), { width: 512, height: 128 } );
	const c = canvas.getContext( '2d' );
	const font = '"Inter", system-ui, sans-serif';
	c.font = `700 44px ${ font }`;
	const top = c.measureText( flight ).width;
	c.font = `500 30px ${ font }`;
	const bottom = aircraft ? c.measureText( aircraft ).width : 0;
	const w = Math.min( 512, Math.max( top, bottom ) + 100 );
	const x0 = ( 512 - w ) / 2;
	c.fillStyle = 'rgba(12, 16, 24, 0.72)';
	c.beginPath();
	c.roundRect( x0, aircraft ? 4 : 24, w, aircraft ? 120 : 80, 24 );
	c.fill();
	c.fillStyle = `#${ new Color( colour ).getHexString() }`;
	c.beginPath();
	c.arc( x0 + 38, aircraft ? 46 : 64, 14, 0, Math.PI * 2 );
	c.fill();
	c.strokeStyle = 'rgba(255,255,255,0.8)';
	c.lineWidth = 3;
	c.stroke();
	c.fillStyle = '#fff';
	c.textBaseline = 'middle';
	c.font = `700 44px ${ font }`;
	c.fillText( flight, x0 + 66, aircraft ? 46 : 64 );
	if ( aircraft ) {

		c.fillStyle = 'rgba(255,255,255,0.78)';
		c.font = `500 30px ${ font }`;
		c.fillText( aircraft, x0 + 66, 94 );

	}

	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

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
	// (Made-up planes are for those the live ones are for: the pass and the owner.)
	const madeUpFor = () => hasPass() || !! supporter?.me?.owner;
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
	// Every plane's paint is in its model's vertices: one material for all of them.
	const planeMaterial = new MeshStandardMaterial( { vertexColors: true, roughness: 0.45, metalness: 0.25 } );
	// Models by aircraft type and livery, made once each: { geometry, lights, spec, livery }.
	const shapes = new Map();
	const shapeOf = row => {

		const spec = planeKind( row[ 3 ], row[ 2 ] );
		const livery = liveryOf( row[ 1 ] );
		const key = `${ spec.kind }|${ spec.length }|${ spec.span }|${ spec.deck }|${ livery.code ?? livery.tail }`;
		if ( ! shapes.has( key ) ) shapes.set( key, { ...( planeArt( spec, livery ) ?? planeModel( spec, livery ) ), spec, livery } );
		// The Blender art (plane-art.js), fetched with the first plane; once it's here, the planes
		// already drawn in code take it on.
		loadPlaneArt().then( ok => {

			if ( ! ok || artIn ) return;
			artIn = true;
			for ( const shape of shapes.values() ) shape.geometry.dispose();
			shapes.clear();
			for ( const plane of planes.values() ) {

				plane.shape = shapeOf( plane.row );
				plane.mesh.geometry = plane.shape.geometry;

			}

		} );
		return shapes.get( key );

	};
	let artIn = false;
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
	// Whether the sky's made up (the Worker's last answer didn't come), and when it was last worked out.
	let madeUp = false;
	let madeUpAt = - Infinity;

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
		madeUp = ! rows && ! TEST?.answer && madeUpFor();
		madeUpAt = - Infinity;
		if ( ! madeUp ) take( rows ?? [], clock - age );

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

				const shape = shapeOf( row );
				const kind = shape.spec.kind;
				const mesh = new Mesh( shape.geometry, planeMaterial );
				mesh.matrixAutoUpdate = false;
				const trail = new Mesh( trailGeometry, trailMaterial );
				trail.matrixAutoUpdate = false;
				trail.visible = false;
				group.add( mesh, trail );
				let seed = 0;
				for ( const c of hex ) seed = ( seed * 33 + c.charCodeAt( 0 ) ) % 997;
				plane = { row, heard, before: null, seed: seed / 997, kind, shape, mesh, trail, label: null, name: flightName( row[ 1 ] ), far: Infinity };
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
			if ( plane.label ) {

				group.remove( plane.label );
				plane.label.material.map.dispose();
				plane.label.material.dispose();

			}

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
			if ( madeUp && clock - madeUpAt >= MADE_UP_EVERY ) {

				madeUpAt = clock;
				take( madeUpPlanes( car.lat, car.lon, Date.now() / 1000, { far: FAR, most: MOST } ), clock );

			}

			const { day, on: timeOfDay } = daylight.sun;
			const light = timeOfDay ? day : 1;
			earth.updateMatrixWorld();
			camera.getWorldPosition( _cam );
			// px per metre at 1 m off (for the lights' sizes).
			lightMaterial.uniforms.scale.value = window.innerHeight / 2 / Math.tan( camera.fov * RAD / 2 ) * drawRatio();
			lightMaterial.uniforms.least.value = MathUtils.lerp( LIGHT_PX[ 1 ], LIGHT_PX[ 0 ], light ) * drawRatio();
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
				plane.far = far;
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

					const { length } = plane.shape.spec;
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
				const spots = plane.shape.lights;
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

			// The nearest few planes' labels, over them.
			const named = [ ...planes.values() ].filter( p => p.mesh.visible && p.name && p.far < LABEL_FAR ).sort( ( a, b ) => a.far - b.far ).slice( 0, LABELS );
			const size = LABEL_SIZE * Math.tan( camera.fov * RAD / 2 ) / Math.tan( 30 * RAD );
			for ( const plane of planes.values() ) {

				const show = named.includes( plane );
				if ( show && ! plane.label ) {

					const map = labelTexture( plane.name, plane.shape.spec.name, plane.shape.livery.tail );
					plane.label = new Sprite( new SpriteMaterial( { map, sizeAttenuation: false, depthWrite: false, fog: false, transparent: true } ) );
					plane.label.center.set( 0.5, - 0.15 );
					plane.label.renderOrder = 2;
					group.add( plane.label );

				}

				if ( ! plane.label ) continue;
				plane.label.visible = show;
				if ( ! show ) continue;
				_p.setFromMatrixPosition( plane.mesh.matrix );
				_u.setFromMatrixColumn( plane.mesh.matrix, 1 );
				plane.label.position.copy( _p ).addScaledVector( _u, plane.shape.spec.length * 0.25 );
				const tall = size * MathUtils.lerp( 1, LABEL_FAR_SHARE, MathUtils.smoothstep( plane.far, 300, LABEL_FAR ) );
				plane.label.scale.set( tall * 4, tall, 1 );
				// (Fading in as it comes near.)
				plane.label.material.opacity = 1 - MathUtils.smoothstep( plane.far, LABEL_FAR * 0.7, LABEL_FAR );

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

		// The planes drawn now (for tests): [ { hex, kind, name ("United 97"), aircraft, airline,
		// labelled, position (scene) } ].
		get shown() {

			return [ ...planes.entries() ].filter( ( [ , p ] ) => p.mesh.visible ).map( ( [ hex, p ] ) => ( { hex, kind: p.kind, name: p.name, aircraft: p.shape.spec.name, airline: p.shape.livery.name ?? null, labelled: !! p.label?.visible, position: new Vector3().setFromMatrixPosition( p.mesh.matrix ) } ) );

		},
		get near() {

			return shownCount;

		},

	};

}
