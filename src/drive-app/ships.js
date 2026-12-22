import {
	AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide,
	Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Points, ShaderMaterial, Sprite, SpriteMaterial, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { labelTexture } from './planes.js';
import { loadShipArt, shipArt, shipMaterial } from './ship-art.js';
import { inShipsBox, shipBearing, shipDetail, shipKind, shipName, shipNow, shipWords } from './ships-rules.js';
import { seaLevelNow, waterAt, waterAtNow } from './sea.js';
import { madeUpBoats } from './made-up-rules.js';
import { drawRatio } from './pixels.js';

// Real ships on the Earth (docs/world-drive.md, "Real ships"), for everyone: the ships really out on
// the water near the car now, from AIS (Finland's Digitraffic, through the Worker's GET /api/ships,
// worker/drive/ships.js), where Finland's coast hears them: the Gulf of Finland, the Åland Sea and
// the Gulf of Bothnia. Each is a simple model of its kind (a passenger ship, a ferry, a cargo ship,
// a tanker, a tug, an icebreaker, a sailing boat...: ships-rules.js's shipKind), its real length and
// beam, on the sea's surface where it is, pointing its real way, carried on along its course between
// the Worker's answers, with a wake behind it if it's under way and its lights: red to port, green
// to starboard, white at the masthead and stern, an anchor light if it's stopped, and a passenger
// ship's windows lit at night. The nearest few are labelled ("Viking XPRS · Passenger ship · 213 m")
// and the chip names the nearest. The pause menu's "Ships on the sea" switch turns them off.
//
// Everywhere else on the sea (and in the Baltic when Digitraffic doesn't answer), the boats are made
// up (made-up-rules.js's madeUpBoats): sailing boats, motor boats, fishing boats, ferries, tugs,
// cargo ships and tankers going to and fro on the open sea's squares of sea.js's map, the same for
// everyone at the same time and place, drawn just as the real ones are.

// Asked again this often (s) while driving where they are; after nothing came back, AGAIN_EMPTY.
const ASK = 60;
const AGAIN_EMPTY = 5 * 60;
// The made-up boats are worked out again this often (s).
const MADE_UP_EVERY = 2;
const BLEND = 3;
const MOST_AGE = 120;
// Ships further than this (m) aren't drawn; the chip counts those within NEAR.
const FAR = 25000;
const NEAR = 15000;
const MOST = 120;
// Within this of the camera (m), and 6 of its lengths more, a ship is drawn with its whole model.
const WHOLE = 250;
const LABELS = 3;
const LABEL_FAR = 6000;
const LABEL_SIZE = 0.085;
const PER_SHIP = 16;
const LIGHT_SIZE = 2.5;
const LIGHT_PX = [ 1, 3 ];
const RED = new Color( 1, 0.12, 0.08 );
const GREEN = new Color( 0.15, 1, 0.3 );
const WHITE = new Color( 1, 1, 1 );
const WARM = new Color( 1, 0.8, 0.5 );
const STORAGE = 'world-drive.ships';
const TEST = import.meta.env?.DEV ? window.worldDriveShipsTest ?? null : null;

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

// Each kind's paint: its hull, the hull's top band, its superstructure, and its label's dot.
export const PAINT = {
	passenger: { hull: 0x1c3460, band: 0xf4f4f2, top: 0xf6f6f3, dot: 0x3d7bd9 },
	ferry: { hull: 0xf2f2ee, band: 0x2363a8, top: 0xf6f6f3, dot: 0x3d7bd9 },
	cargo: { hull: 0x283a57, band: 0x7a2a22, top: 0xeeeeea, dot: 0x6aa84f },
	tanker: { hull: 0x7b1e1e, band: 0x1d1d1d, top: 0xeeeeea, dot: 0xc0392b },
	tug: { hull: 0x1b1b1b, band: 0xd23a22, top: 0xf0f0ec, dot: 0xe67e22 },
	pilot: { hull: 0x1b1b1b, band: 0xf2f2ee, top: 0xf2f2ee, dot: 0xe67e22 },
	rescue: { hull: 0xe8641c, band: 0xe8641c, top: 0xf2f2ee, dot: 0xe67e22 },
	icebreaker: { hull: 0x161616, band: 0xb3261e, top: 0xf4f4f0, dot: 0xd9b23d },
	fishing: { hull: 0x2b5c8a, band: 0xf0f0ec, top: 0xf0f0ec, dot: 0x8e7cc3 },
	sailing: { hull: 0xf4f4f2, band: 0x274b7a, top: 0xf4f4f2, dot: 0xffffff },
	pleasure: { hull: 0xf4f4f2, band: 0x274b7a, top: 0xdedfe2, dot: 0xffffff },
	fast: { hull: 0xf4f4f2, band: 0xc0392b, top: 0xdedfe2, dot: 0x3d7bd9 },
	navy: { hull: 0x7d858c, band: 0x7d858c, top: 0x8c949b, dot: 0x95a5a6 },
	work: { hull: 0x3f5266, band: 0xe0b23a, top: 0xeeeeea, dot: 0x95a5a6 },
	other: { hull: 0x3f5266, band: 0xd9d9d6, top: 0xeeeeea, dot: 0x95a5a6 },
};
const CONTAINERS = [ 0xb03a2e, 0x2e6fb0, 0x2f8f4e, 0xd9a43d, 0x6c3483, 0xd35400, 0x7f8c8d, 0x1a5276 ];

// A ship's model: one geometry, its paint in its vertices, the bow along +z, up +y, port +x, the
// waterline at y 0; and its lights' places (m) in that frame.
export function shipModel( { kind, length: L, beam: B }, seed ) {

	const paint = PAINT[ kind ];
	const parts = [];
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
	const small = L < 40;
	const big = kind === 'passenger' || kind === 'cargo' || kind === 'tanker' || kind === 'icebreaker';
	// Its hull, out of the water this high, pointed at the bow.
	const free = MathUtils.clamp( L * ( big ? 0.055 : 0.07 ), 0.5, 12 );
	const hull = new BoxGeometry( B, free * 1.4, L, 1, 2, 16 ).translate( 0, free * 0.3, 0 );
	const p = hull.attributes.position;
	for ( let i = 0; i < p.count; i ++ ) {

		const z = p.getZ( i ) / L;
		let x = p.getX( i );
		if ( z > 0.15 ) x *= 1 - 0.94 * ( ( z - 0.15 ) / 0.35 ) ** 1.7;
		if ( z < - 0.42 ) x *= 0.92;
		if ( p.getY( i ) < 0 ) x *= 0.8;
		p.setX( i, x );
		// (The bow's sheer: a little higher at the front.)
		if ( p.getY( i ) > 0 && z > 0.2 ) p.setY( i, p.getY( i ) + free * 0.25 * ( z - 0.2 ) / 0.3 );

	}

	hull.computeVertexNormals();
	add( hull, paint.band, { below: free * 0.75, colour: paint.hull } );
	const deck = free;
	let mast = [ 0, deck + Math.max( 2, L * 0.08 ), L * 0.2 ];
	const windows = [];
	// A block of decks: w wide, h tall, l long, its middle at z, from y.
	const block = ( w, h, l, z, y = deck, colour = paint.top ) => add( new BoxGeometry( w, h, l ).translate( 0, y + h / 2, z ), colour );

	if ( kind === 'passenger' ) {

		const decks = MathUtils.clamp( Math.round( L / 28 ), 2, 8 );
		const h = 2.8;
		for ( let d = 0; d < decks; d ++ ) {

			const l = L * ( 0.72 - d * 0.045 );
			const z = - L * 0.04 - d * L * 0.01;
			block( B * ( d === 0 ? 0.96 : 0.9 ), h, l, z, deck + d * h );
			// Its windows: a dark band down each side, lit at night.
			for ( const side of [ 1, - 1 ] ) add( new BoxGeometry( 0.1, h * 0.35, l * 0.94 ).translate( side * B * ( d === 0 ? 0.485 : 0.455 ), deck + d * h + h * 0.55, z ), 0x203047 );
			if ( d < 4 ) for ( const side of [ 1, - 1 ] ) for ( let k = - 2; k <= 2; k ++ ) windows.push( [ side * B * 0.5, deck + d * h + h * 0.55, z + k * l * 0.19 ] );

		}

		add( new BoxGeometry( B * 0.22, 7, L * 0.07 ).translate( 0, deck + decks * 2.8 + 3, - L * 0.22 ), 0xb3261e );
		mast = [ 0, deck + decks * 2.8 + 6, L * 0.12 ];

	} else if ( kind === 'cargo' ) {

		// Containers from just behind the bow to the bridge, in stacks of 2 to 4.
		const rows = Math.max( 2, Math.floor( L * 0.6 / 13 ) );
		const across = Math.max( 2, Math.floor( B * 0.9 / 2.5 ) );
		let n = seed * 97;
		for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < across; c ++ ) {

			n = ( n * 31 + 7 ) % 1009;
			const tall = 1 + n % 3;
			const x = ( c - ( across - 1 ) / 2 ) * 2.5;
			const z = - L * 0.28 + ( r + 0.5 ) * L * 0.6 / rows;
			add( new BoxGeometry( 2.4, 2.6 * tall, L * 0.6 / rows * 0.92 ).translate( x, deck + 1.3 * tall, z ), CONTAINERS[ n % CONTAINERS.length ] );

		}

		block( B * 0.9, 13, L * 0.08, - L * 0.38 );
		add( new BoxGeometry( B * 0.18, 5, L * 0.05 ).translate( 0, deck + 15, - L * 0.43 ), 0x1d1d1d );
		mast = [ 0, deck + 18, - L * 0.37 ];
		for ( const side of [ 1, - 1 ] ) windows.push( [ side * B * 0.45, deck + 11, - L * 0.38 ] );

	} else if ( kind === 'tanker' ) {

		add( new BoxGeometry( 1, 1, L * 0.65 ).translate( 0, deck + 0.5, L * 0.02 ), 0x9aa0a6 );
		add( new BoxGeometry( B * 0.1, 3, 2 ).translate( 0, deck + 1.5, 0 ), 0x9aa0a6 );
		block( B * 0.9, 12, L * 0.09, - L * 0.38 );
		add( new BoxGeometry( B * 0.18, 5, L * 0.05 ).translate( 0, deck + 14, - L * 0.43 ), 0x1d1d1d );
		mast = [ 0, deck + 17, - L * 0.37 ];
		for ( const side of [ 1, - 1 ] ) windows.push( [ side * B * 0.45, deck + 10, - L * 0.38 ] );

	} else if ( kind === 'icebreaker' ) {

		block( B * 0.8, 3, L * 0.38, L * 0.08 );
		block( B * 0.7, 3, L * 0.3, L * 0.1, deck + 3 );
		block( B * 0.6, 3, L * 0.18, L * 0.14, deck + 6 );
		add( new BoxGeometry( B * 0.25, 6, L * 0.06 ).translate( 0, deck + 9, - L * 0.08 ), 0xd9b23d );
		mast = [ 0, deck + 15, L * 0.14 ];
		for ( const side of [ 1, - 1 ] ) for ( const z of [ 0, 0.1, 0.2 ] ) windows.push( [ side * B * 0.4, deck + 4.5, L * z ] );

	} else if ( kind === 'sailing' ) {

		const tall = L * 1.3;
		add( new CylinderGeometry( 0.08, 0.1, tall, 6 ).translate( 0, deck + tall / 2, L * 0.08 ), 0xcfd2d6 );
		const sail = new BufferGeometry();
		sail.setAttribute( 'position', new BufferAttribute( new Float32Array( [ 0, deck + 1, L * 0.06, 0, deck + tall * 0.95, L * 0.07, 0, deck + 1, - L * 0.36 ] ), 3 ) );
		sail.computeVertexNormals();
		add( sail, 0xf4f1ea );
		block( B * 0.5, 0.8, L * 0.25, - L * 0.1 );
		mast = [ 0, deck + tall, L * 0.08 ];

	} else {

		// A working boat's (or the rest's) cabin and bridge, forward of the middle.
		const h = small ? Math.max( 1.6, L * 0.09 ) : 3;
		const decks = small ? 1 : 2;
		const at = kind === 'fishing' ? - L * 0.25 : kind === 'tug' || kind === 'pilot' || kind === 'rescue' ? L * 0.08 : L * 0.05;
		for ( let d = 0; d < decks; d ++ ) block( B * ( 0.75 - d * 0.1 ), h, L * ( kind === 'ferry' ? 0.6 : 0.3 ) * ( 1 - d * 0.25 ), at, deck + d * h );
		if ( kind === 'ferry' ) for ( const side of [ 1, - 1 ] ) for ( let k = - 1; k <= 1; k ++ ) windows.push( [ side * B * 0.38, deck + h * 0.6, at + k * L * 0.18 ] );
		mast = [ 0, deck + decks * h + Math.max( 1.5, L * 0.08 ), at ];
		add( new CylinderGeometry( 0.08, 0.1, mast[ 1 ] - deck, 6 ).translate( 0, ( mast[ 1 ] + deck ) / 2, at ), 0xcfd2d6 );

	}

	const side = [ B * 0.5, deck + Math.min( 6, free + 1 ), big ? - L * 0.3 : L * 0.05 ];
	return {
		geometry: mergeGeometries( parts ),
		lights: { mast, port: side, starboard: [ - side[ 0 ], side[ 1 ], side[ 2 ] ], stern: [ 0, deck + 1, - L * 0.5 ] },
		windows: windows.slice( 0, PER_SHIP - 5 ),
		dot: paint.dot,
	};

}

// A wake's fade: bright by the stern, gone at its end and at its sides.
function wakeFade() {

	const canvas = Object.assign( document.createElement( 'canvas' ), { width: 32, height: 64 } );
	const c = canvas.getContext( '2d' );
	const along = c.createLinearGradient( 0, 0, 0, 64 );
	along.addColorStop( 0, '#fff' );
	along.addColorStop( 0.25, '#999' );
	along.addColorStop( 1, '#000' );
	c.fillStyle = along;
	c.fillRect( 0, 0, 32, 64 );
	c.globalCompositeOperation = 'multiply';
	const across = c.createLinearGradient( 0, 0, 32, 0 );
	across.addColorStop( 0, '#000' );
	across.addColorStop( 0.3, '#fff' );
	across.addColorStop( 0.5, '#777' );
	across.addColorStop( 0.7, '#fff' );
	across.addColorStop( 1, '#000' );
	c.fillStyle = across;
	c.fillRect( 0, 0, 32, 64 );
	return new CanvasTexture( canvas );

}

// A wake 1 m wide at the stern and 3 at its end, 1 m long (scaled to each ship's), back along -z.
function wakeGeometry() {

	const g = new BufferGeometry();
	g.setAttribute( 'position', new BufferAttribute( new Float32Array( [ - 0.5, 0, 0, 0.5, 0, 0, - 1.5, 0, - 1, 1.5, 0, - 1 ] ), 3 ) );
	g.setAttribute( 'uv', new BufferAttribute( new Float32Array( [ 0, 1, 1, 1, 0, 0, 1, 0 ] ), 2 ) );
	g.setIndex( [ 0, 2, 1, 1, 2, 3 ] );
	return g;

}

// scene; earth: the Earth's group (its frame, the ellipsoid's); ellipsoid: the globe's; camera;
// daylight: daylight.js's; pause: the pause menu (its switch); chip: the chip's element, or null.
export function createShips( { scene, earth, ellipsoid, camera, daylight, pause, chip = null } ) {

	const box = pause?.querySelector( '.ships-toggle' );
	let wanted = read() !== 'off';
	if ( box ) {

		box.checked = wanted;
		box.addEventListener( 'change', () => {

			wanted = box.checked;
			write( wanted ? 'on' : 'off' );

		} );

	}

	const group = new Group();
	group.name = 'real-ships';
	// (Drawn in code, until the art's in, they've no finish of their own; the art's metal would be black
	// out here, with no sky for it to shine with.)
	const plainMaterial = new MeshStandardMaterial( { vertexColors: true, roughness: 0.6, metalness: 0.1 } );
	const artMaterial = shipMaterial( { metalness: 0.2 } );
	const shapes = new Map();
	const shapeOf = ( row, seed ) => {

		const spec = shipKind( row );
		// (Under way, a sailing boat has its sails set.)
		const drawn = spec.kind === 'sailing' && ! row[ 12 ] ? { ...spec, kind: 'sailing-up' } : spec;
		const key = `${ drawn.kind }|${ Math.round( spec.length ) }|${ Math.round( spec.beam ) }`;
		if ( ! shapes.has( key ) ) {

			const art = shipArt( drawn, PAINT[ spec.kind ] );
			shapes.set( key, art ? { ...art, light: shipArt( drawn, PAINT[ spec.kind ], true ).geometry, windows: art.windows.slice( 0, PER_SHIP - 5 ), dot: PAINT[ spec.kind ].dot, spec } : { ...shipModel( spec, seed ), spec } );

		}

		// The Blender art (ship-art.js), fetched with the first ship; once it's here, the ships
		// already drawn in code take it on.
		loadShipArt().then( ok => {

			if ( ! ok || artIn ) return;
			artIn = true;
			for ( const shape of shapes.values() ) shape.geometry.dispose();
			shapes.clear();
			for ( const ship of ships.values() ) {

				ship.shape = shapeOf( ship.row, ship.seed );
				ship.mesh.geometry = ship.shape.geometry;
				ship.mesh.material = ship.shape.light ? artMaterial : plainMaterial;

			}

		} );
		return shapes.get( key );

	};
	let artIn = false;
	const wakeShape = wakeGeometry();
	const wakeMaterial = new MeshBasicMaterial( { color: 0xffffff, transparent: true, opacity: 0.7, alphaMap: wakeFade(), depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 2 } );

	const lightPositions = new Float32Array( MOST * PER_SHIP * 3 );
	const lightColours = new Float32Array( MOST * PER_SHIP * 3 );
	const lightSizes = new Float32Array( MOST * PER_SHIP );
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
	lightPoints.name = 'ship-lights';
	group.add( lightPoints );

	// mmsi → { row, heard (s, this page's clock), before, changed, seed, shape, mesh, wake, label, far }.
	const ships = new Map();
	let clock = 0;
	let nextAsk = 0;
	let asking = false;
	let near = 0;
	let nearest = null;
	// Whether the Worker's last answer came (false: it didn't, so the boats are made up meanwhile), and
	// when the made-up boats were last worked out.
	let realOk = true;
	let madeUpAt = - Infinity;

	async function ask( car ) {

		asking = true;
		let rows = null;
		let age = 0;
		try {

			const res = TEST?.answer ? { status: 200, json: async () => TEST.answer( car ) } : await fetch( '/api/ships', { credentials: 'same-origin' } );
			const answer = res.status === 200 ? await res.json() : null;
			rows = Array.isArray( answer?.ships ) ? answer.ships : null;
			if ( Number.isFinite( answer?.at ) ) age = MathUtils.clamp( ( Date.now() - answer.at ) / 1000, 0, MOST_AGE );

		} catch {

			rows = null;

		}

		asking = false;
		nextAsk = clock + ( rows ? ASK : AGAIN_EMPTY );
		realOk = !! rows;
		if ( rows ) take( rows, clock - age, car );
		else madeUpAt = - Infinity;

	}

	// The ships heard at `heard` (this page's clock): those within FAR of the car (and MOST at most).
	function take( rows, heard, car = null ) {

		const close = car ? rows.map( row => [ row, shipBearing( car, { lat: row[ 1 ], lon: row[ 2 ] } ).far ] ).filter( ( [ , far ] ) => far < FAR * 1.3 ).sort( ( a, b ) => a[ 1 ] - b[ 1 ] ).slice( 0, MOST ).map( ( [ row ] ) => row ) : [];
		const seen = new Set();
		for ( const row of close ) {

			const id = row[ 0 ];
			seen.add( id );
			let ship = ships.get( id );
			if ( ! ship ) {

				const seed = ( id % 997 ) / 997;
				const shape = shapeOf( row, seed );
				const mesh = new Mesh( shape.geometry, shape.light ? artMaterial : plainMaterial );
				mesh.matrixAutoUpdate = false;
				const wake = new Mesh( wakeShape, wakeMaterial );
				wake.matrixAutoUpdate = false;
				wake.visible = false;
				group.add( mesh, wake );
				ship = { row, heard, before: null, changed: - Infinity, seed, shape, mesh, wake, label: null, far: Infinity, name: shipName( row ) };
				ships.set( id, ship );

			} else if ( row.join() !== ship.row.join() ) {

				ship.before = { row: ship.row, heard: ship.heard };
				ship.row = row;
				ship.heard = heard;
				ship.changed = clock;

			}

		}

		for ( const [ id, ship ] of ships ) {

			if ( seen.has( id ) ) continue;
			group.remove( ship.mesh, ship.wake );
			if ( ship.label ) {

				group.remove( ship.label );
				ship.label.material.map.dispose();
				ship.label.material.dispose();

			}

			ships.delete( id );

		}

	}

	function clear() {

		take( [] );
		nextAsk = 0;
		madeUpAt = - Infinity;
		realOk = true;

	}

	function placeOf( ship ) {

		const now = shipNow( ship.row, clock - ship.heard );
		if ( ! ship.before || clock - ship.changed >= BLEND ) return now;
		const was = shipNow( ship.before.row, clock - ship.before.heard );
		const e = MathUtils.smoothstep( clock - ship.changed, 0, BLEND );
		let turn = now.heading - was.heading;
		turn -= Math.round( turn / 360 ) * 360;
		return { lat: MathUtils.lerp( was.lat, now.lat, e ), lon: MathUtils.lerp( was.lon, now.lon, e ), heading: was.heading + turn * e, speed: MathUtils.lerp( was.speed, now.speed, e ) };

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

	return {

		group,

		// Every frame. dt (s); car: { lat, lon } while driving on the Earth (paused too), else null.
		update( dt, { car } ) {

			clock += dt;
			const on = !! car && wanted;
			if ( ! on ) {

				if ( group.parent ) group.removeFromParent();
				if ( ships.size ) clear();
				if ( chip && ! chip.hidden ) chip.hidden = true;
				return;

			}

			if ( ! group.parent ) scene.add( group );
			const real = inShipsBox( car.lat, car.lon );
			if ( real && ! asking && clock >= nextAsk ) ask( car );
			if ( ( ! real || ! realOk ) && clock - madeUpAt >= MADE_UP_EVERY ) {

				// (sea.js's map, fetched the first time: no boats till it's here.)
				waterAt( car.lat, car.lon );
				if ( waterAtNow( car.lat, car.lon ) ) {

					madeUpAt = clock;
					take( madeUpBoats( car.lat, car.lon, Date.now() / 1000, ( lat, lon ) => waterAtNow( lat, lon )?.kind ?? null, { far: FAR * 1.2, most: MOST } ), clock, car );

				}

			}

			const { day, on: timeOfDay } = daylight.sun;
			const light = timeOfDay ? day : 1;
			earth.updateMatrixWorld();
			camera.getWorldPosition( _cam );
			const ratio = drawRatio();
			lightMaterial.uniforms.scale.value = window.innerHeight / 2 / Math.tan( camera.fov * RAD / 2 ) * ratio;
			lightMaterial.uniforms.least.value = MathUtils.lerp( LIGHT_PX[ 1 ], LIGHT_PX[ 0 ], light ) * ratio;
			let n = 0;
			near = 0;
			nearest = null;
			for ( const ship of ships.values() ) {

				const at = placeOf( ship );
				const lat = at.lat * RAD;
				const lon = at.lon * RAD;
				// (TEST.lift: on the test pad, whose frame isn't the real Earth's, how far to lift them onto its sea.)
				const sea = seaLevelNow( at.lat, at.lon ) + ( TEST?.lift ?? 0 );
				ellipsoid.getCartographicToPosition( lat, lon, sea, _p );
				ellipsoid.getCartographicToPosition( lat + 1e-5, lon, sea, _n );
				ellipsoid.getCartographicToPosition( lat, lon, sea + 1, _u );
				_p.applyMatrix4( earth.matrixWorld );
				_n.applyMatrix4( earth.matrixWorld ).sub( _p ).normalize();
				_u.applyMatrix4( earth.matrixWorld ).sub( _p ).normalize();
				const far = _p.distanceTo( _cam );
				ship.far = far;
				const shown = far < FAR;
				ship.mesh.visible = shown;
				// (Its light model once it's too far off to tell.)
				if ( ship.shape.light ) ship.mesh.geometry = far > WHOLE + ship.shape.spec.length * 6 ? ship.shape.light : ship.shape.geometry;
				if ( ! shown ) {

					ship.wake.visible = false;
					continue;

				}

				if ( far < NEAR ) {

					near ++;
					if ( ! nearest || far < nearest.far ) nearest = { name: ship.name, far, way: shipBearing( car, at ).way };

				}

				// Its frame: its bow's way, up, its port side; rocking a little on the swell.
				const east = _x.crossVectors( _n, _u ).normalize();
				_f.copy( _n ).multiplyScalar( Math.cos( at.heading * RAD ) ).addScaledVector( east, Math.sin( at.heading * RAD ) ).normalize();
				const { length, beam } = ship.shape.spec;
				const rock = 0.025 * Math.min( 1, 40 / length );
				const roll = Math.sin( clock * 0.9 + ship.seed * 40 ) * rock;
				const pitch = Math.sin( clock * 0.7 + ship.seed * 70 ) * rock * 0.4;
				const port = _x.crossVectors( _u, _f ).normalize();
				const up = _y.copy( _u );
				_f.addScaledVector( up, pitch ).normalize();
				const P2 = port.clone().multiplyScalar( Math.cos( roll ) ).addScaledVector( up, Math.sin( roll ) );
				const U2 = _y.crossVectors( _f, P2 ).normalize();
				_m.makeBasis( P2, U2, _f ).setPosition( _p );
				ship.mesh.matrix.copy( _m );
				ship.mesh.matrixWorldNeedsUpdate = true;

				// Its wake, if it's under way.
				const wake = at.speed > 0.7 && far < FAR * 0.6;
				ship.wake.visible = wake;
				if ( wake ) {

					const long = Math.min( length * 4, at.speed * 25 + length );
					ship.wake.matrix.makeBasis( port.clone().multiplyScalar( beam ), _u, _f.clone().multiplyScalar( long ) );
					ship.wake.matrix.setPosition( _p.clone().addScaledVector( _f, - length * 0.45 ).addScaledVector( _u, 0.15 ) );
					ship.wake.matrixWorldNeedsUpdate = true;

				}

				// Its lights: brighter at night, faint by day.
				if ( n + PER_SHIP > MOST * PER_SHIP ) continue;
				const strength = MathUtils.lerp( 1.5, 0.25, light );
				const put = ( [ x, y, z ], colour, s, size = LIGHT_SIZE ) => {

					_light.set( x, y, z ).applyMatrix4( _m );
					lightPositions.set( [ _light.x, _light.y, _light.z ], n * 3 );
					lightColours.set( [ colour.r * s, colour.g * s, colour.b * s ], n * 3 );
					lightSizes[ n ] = s > 0.001 ? size : 0;
					n ++;

				};
				const spots = ship.shape.lights;
				if ( ship.row[ 12 ] ) put( spots.mast, WHITE, strength );
				else {

					put( spots.mast, WHITE, strength );
					put( spots.port, RED, strength );
					put( spots.starboard, GREEN, strength );
					put( spots.stern, WHITE, strength * 0.8 );

				}

				const glow = MathUtils.smoothstep( 1 - light, 0.3, 0.8 );
				if ( glow > 0.01 ) for ( const w of ship.shape.windows ) put( w, WARM, glow * 1.3, LIGHT_SIZE * 1.6 );

			}

			// The nearest few's labels, over them.
			// (A further one whose label would lie over a nearer one's on the screen goes without.)
			// (Smaller on a narrow, upright screen, where a label as tall would run off its sides.)
			const size = LABEL_SIZE * Math.tan( camera.fov * RAD / 2 ) / Math.tan( 30 * RAD ) * MathUtils.clamp( camera.aspect / 0.9, 0.55, 1 );
			const named = [];
			const spots = [];
			for ( const ship of [ ...ships.values() ].filter( s => s.mesh.visible && s.far < LABEL_FAR ).sort( ( a, b ) => a.far - b.far ) ) {

				if ( named.length === LABELS ) break;
				_p.setFromMatrixPosition( ship.mesh.matrix ).project( camera );
				if ( _p.z > 1 ) continue;
				if ( spots.some( ( [ x, y ] ) => Math.abs( x - _p.x ) * camera.aspect < size * 8 && Math.abs( y - _p.y ) < size * 2.4 ) ) continue;
				spots.push( [ _p.x, _p.y ] );
				named.push( ship );

			}

			for ( const ship of ships.values() ) {

				const show = named.includes( ship );
				if ( show && ! ship.label ) {

					const map = labelTexture( ship.name, shipDetail( ship.row ), ship.shape.dot );
					ship.label = new Sprite( new SpriteMaterial( { map, sizeAttenuation: false, depthWrite: false, fog: false, transparent: true } ) );
					ship.label.center.set( 0.5, - 0.15 );
					ship.label.renderOrder = 2;
					group.add( ship.label );

				}

				if ( ! ship.label ) continue;
				ship.label.visible = show;
				if ( ! show ) continue;
				_p.setFromMatrixPosition( ship.mesh.matrix );
				_u.setFromMatrixColumn( ship.mesh.matrix, 1 );
				ship.label.position.copy( _p ).addScaledVector( _u, ship.shape.lights.mast[ 1 ] + 4 );
				const tall = size * MathUtils.lerp( 1, 0.55, MathUtils.smoothstep( ship.far, 300, LABEL_FAR ) );
				ship.label.scale.set( tall * 4, tall, 1 );
				ship.label.material.opacity = 1 - MathUtils.smoothstep( ship.far, LABEL_FAR * 0.7, LABEL_FAR );

			}

			lightSizes.fill( 0, n );
			lightGeometry.attributes.position.needsUpdate = true;
			lightGeometry.attributes.colour.needsUpdate = true;
			lightGeometry.attributes.size.needsUpdate = true;
			lightGeometry.setDrawRange( 0, n );
			if ( chip ) {

				const words = shipWords( nearest, near );
				if ( chip.textContent !== words ) chip.textContent = words;
				chip.hidden = ! words;

			}

		},

		clear,

		// The ships drawn now (for tests): [ { mmsi, kind, name, labelled, wake, position (scene) } ].
		get shown() {

			return [ ...ships.entries() ].filter( ( [ , s ] ) => s.mesh.visible ).map( ( [ mmsi, s ] ) => ( { mmsi, kind: s.shape.spec.kind, name: s.name, far: s.far, labelled: !! s.label?.visible, wake: s.wake.visible, position: new Vector3().setFromMatrixPosition( s.mesh.matrix ) } ) );

		},
		get near() {

			return near;

		},

	};

}
