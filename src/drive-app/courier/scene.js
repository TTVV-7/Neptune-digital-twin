// The courier race's few blocks in 3D (three.js), kept small: it loads over City Drive's own loading screen, on
// phones too. Streets and buildings are one mesh each, no shadows, no models to fetch. The world's x is east and its
// z south; a heading is radians clockwise from north.
import { AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestMipmapLinearFilter, PerspectiveCamera, PlaneGeometry, Quaternion, RepeatWrapping, Scene, ShapeUtils, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer } from 'three';
import { lightAt } from './sim.js';

const SKY = 0xa9cdee, LIT = { green: 0x2ee66b, amber: 0xffb020, red: 0xff3030 };

// Flat shapes gathered into one mesh.
function gatherer() {

	const position = [], colour = [], uv = [];
	const c = new Color();
	return {
		// a, b, c: [ x, y, z ]; t: their places on the picture, when there's one
		tri( a, b, d, hex, t ) {

			c.set( hex );
			position.push( ...a, ...b, ...d );
			for ( let i = 0; i < 3; i ++ ) colour.push( c.r, c.g, c.b );
			uv.push( ...( t ?? [ 0, 0, 0, 0, 0, 0 ] ) );

		},
		mesh( material ) {

			const geometry = new BufferGeometry();
			for ( const [ name, list, size ] of [ [ 'position', position, 3 ], [ 'color', colour, 3 ], [ 'uv', uv, 2 ] ] ) geometry.setAttribute( name, new BufferAttribute( new Float32Array( list ), size ) );
			geometry.computeVertexNormals();
			return new Mesh( geometry, material );

		},
	};

}

// A street as a flat strip `wide` across, `y` up, with round ends to close its joins.
function strip( to, p, wide, y, hex ) {

	const half = wide / 2;
	for ( let i = 0; i + 3 < p.length; i += 2 ) {

		const ax = p[ i ], az = - p[ i + 1 ], bx = p[ i + 2 ], bz = - p[ i + 3 ], long = Math.hypot( bx - ax, bz - az ) || 1;
		const nx = - ( bz - az ) / long * half, nz = ( bx - ax ) / long * half;
		to.tri( [ ax + nx, y, az + nz ], [ bx + nx, y, bz + nz ], [ bx - nx, y, bz - nz ], hex );
		to.tri( [ ax + nx, y, az + nz ], [ bx - nx, y, bz - nz ], [ ax - nx, y, az - nz ], hex );

	}
	for ( let i = 0; i < p.length; i += 2 ) for ( let k = 0; k < 8; k ++ ) {

		const a = k * Math.PI / 4, b = ( k + 1 ) * Math.PI / 4, x = p[ i ], z = - p[ i + 1 ];
		to.tri( [ x, y, z ], [ x + Math.cos( b ) * half, y, z + Math.sin( b ) * half ], [ x + Math.cos( a ) * half, y, z + Math.sin( a ) * half ], hex );

	}

}

// One floor and bay of windows, repeated up and along every wall.
function windows() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const g = canvas.getContext( '2d' );
	g.fillStyle = '#fff'; g.fillRect( 0, 0, 64, 64 );
	g.fillStyle = '#5d7287'; g.fillRect( 12, 14, 40, 36 );
	g.fillStyle = '#8fa6bb'; g.fillRect( 14, 16, 17, 32 );
	const texture = new CanvasTexture( canvas );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.colorSpace = SRGBColorSpace;
	texture.minFilter = NearestMipmapLinearFilter;
	return texture;

}

function label( text, colour ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 256; canvas.height = 64;
	const g = canvas.getContext( '2d' );
	g.font = '800 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
	g.lineWidth = 7; g.strokeStyle = '#071018'; g.strokeText( text, 128, 32, 250 );
	g.fillStyle = colour; g.fillText( text, 128, 32, 250 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	const sprite = new Sprite( new SpriteMaterial( { map: texture, depthTest: false, transparent: true } ) );
	sprite.scale.set( 2.6, 0.65, 1 );
	sprite.renderOrder = 5;
	return sprite;

}

const box = ( w, h, d, colour, x = 0, y = 0, z = 0, material = null ) => {

	const mesh = new Mesh( new BoxGeometry( w, h, d ), material ?? new MeshLambertMaterial( { color: colour } ) );
	mesh.position.set( x, y, z );
	return mesh;

};

// A courier on a bike, facing - z.
function rider( colour, ghost = false ) {

	const group = new Group(), of = c => new MeshLambertMaterial( { color: c, transparent: ghost, opacity: ghost ? 0.55 : 1 } );
	const tyre = of( 0x15181c );
	for ( const z of [ - 0.6, 0.6 ] ) {

		const wheel = new Mesh( new TorusGeometry( 0.34, 0.06, 6, 16 ), tyre );
		wheel.rotation.y = Math.PI / 2; wheel.position.set( 0, 0.4, z );
		group.add( wheel );

	}
	group.add( box( 0.08, 0.08, 1.05, 0, 0, 0.62, 0, of( 0xd8dde3 ) ), box( 0.6, 0.07, 0.07, 0, 0, 1, - 0.55, tyre ) );
	const back = box( 0.42, 0.62, 0.3, 0, 0, 1.2, 0, of( colour ) );
	back.rotation.x = - 0.6;
	const bag = box( 0.62, 0.55, 0.45, 0, 0, 1.45, 0.32, of( ghost ? colour : 0xff6b1a ) );
	const head = new Mesh( new SphereGeometry( 0.2, 10, 8 ), of( ghost ? colour : 0xffffff ) );
	head.position.set( 0, 1.68, - 0.32 );
	group.add( back, bag, head, box( 0.14, 0.7, 0.16, 0, - 0.16, 0.7, 0.14, tyre ), box( 0.14, 0.7, 0.16, 0, 0.16, 0.7, 0.14, tyre ) );
	return group;

}

/**
 * @param canvas the page's
 * @param course the course's file, with its start and drops
 */
export function createScene( canvas, course ) {

	const renderer = new WebGLRenderer( { canvas, antialias: true, powerPreference: 'high-performance' } );
	renderer.setPixelRatio( Math.min( 1.6, devicePixelRatio || 1 ) );
	const scene = new Scene();
	scene.background = new Color( SKY );
	scene.fog = new Fog( SKY, 110, 330 );
	const camera = new PerspectiveCamera( 62, 1, 0.5, 1600 );
	const sun = new DirectionalLight( 0xfff1d8, 1.7 );
	sun.position.set( 0.5, 1, 0.3 );
	scene.add( new AmbientLight( 0xcdd9ee, 1.5 ), sun );

	const [ wide, tall ] = course.size;
	const ground = new Mesh( new PlaneGeometry( wide * 2 + 500, tall * 2 + 500 ), new MeshLambertMaterial( { color: 0xb9b4a6 } ) );
	ground.rotation.x = - Math.PI / 2; ground.position.y = - 0.05;
	scene.add( ground );
	const flat = gatherer();
	for ( const { p, w, k } of course.streets ) if ( k ) strip( flat, p, w + 3.2, 0.01 + k * 0.001, 0xd4d1c8 ); else strip( flat, p, w * 0.7, 0.005, 0xa89f8c );
	for ( const { p, w, k } of course.streets ) if ( k ) strip( flat, p, w, 0.03 + k * 0.001, 0x454c56 );
	for ( const { p, k } of course.streets ) if ( k === 2 ) strip( flat, p, 0.28, 0.045, 0xe8c33a );
	const paint = new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } );
	scene.add( flat.mesh( paint ) );

	const walls = gatherer(), roofs = gatherer();
	for ( const [ high, colour, p ] of course.buildings ) {

		const points = [];
		for ( let i = 0; i < p.length; i += 2 ) points.push( new Vector2( p[ i ], p[ i + 1 ] ) );
		if ( points.length > 3 && points[ 0 ].distanceTo( points[ points.length - 1 ] ) < 0.5 ) points.pop();
		const h = Math.max( 3, high );
		let run = 0;
		points.forEach( ( a, i ) => {

			const b = points[ ( i + 1 ) % points.length ], long = a.distanceTo( b ), u0 = run / 3.2, u1 = ( run + long ) / 3.2, v = h / 3.2;
			run += long;
			walls.tri( [ a.x, 0, - a.y ], [ b.x, 0, - b.y ], [ b.x, h, - b.y ], colour, [ u0, 0, u1, 0, u1, v ] );
			walls.tri( [ a.x, 0, - a.y ], [ b.x, h, - b.y ], [ a.x, h, - a.y ], colour, [ u0, 0, u1, v, u0, v ] );

		} );
		const roof = new Color( colour ).multiplyScalar( 0.72 );
		for ( const [ a, b, d ] of ShapeUtils.triangulateShape( points, [] ) ) roofs.tri( [ points[ a ].x, h, - points[ a ].y ], [ points[ b ].x, h, - points[ b ].y ], [ points[ d ].x, h, - points[ d ].y ], roof );

	}
	const wallPaint = new MeshLambertMaterial( { vertexColors: true, side: DoubleSide, map: windows() } );
	scene.add( walls.mesh( wallPaint ), roofs.mesh( paint ) );

	// The lights: at each way in, a line across its lane and a lamp on a post, both in its colour.
	const lamps = [];
	course.lights.forEach( ( light, i ) => {

		for ( let q = 0; q < 4; q ++ ) {

			const h = light.axis * Math.PI / 180 + q * Math.PI / 2, ux = Math.sin( h ), uy = Math.cos( h );
			const x = light.at[ 0 ] - ux * light.r, y = light.at[ 1 ] - uy * light.r, material = new MeshBasicMaterial( { fog: false } );
			const line = box( 5, 0.06, 0.7, 0, x + uy * 2.7, 0.07, - ( y - ux * 2.7 ), material );
			line.rotation.y = - h;
			const px = x + uy * 6.4, pz = - ( y - ux * 6.4 );
			const lamp = new Mesh( new SphereGeometry( 0.55, 10, 8 ), material );
			lamp.position.set( px, 4.4, pz );
			scene.add( line, lamp, box( 0.18, 4.4, 0.18, 0x39414b, px, 2.2, pz ) );
			lamps.push( { material, light, i, h } );

		}

	} );

	// The drops: a beacon each, the next one bright and turning.
	const beacons = course.drops.map( ( [ x, y ], i ) => {

		const group = new Group(), material = new MeshBasicMaterial( { color: 0xffd60a, transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false, fog: false } );
		const beam = new Mesh( new CylinderGeometry( 3.2, 3.2, 40, 20, 1, true ), material );
		beam.position.y = 20;
		const number = label( `Drop ${ i + 1 }`, '#ffd60a' );
		number.position.y = 7; number.scale.set( 9, 2.25, 1 );
		group.add( beam, number );
		group.position.set( x, 0, - y );
		scene.add( group );
		return { group, material };

	} );

	const me = rider( 0x2457c5 );
	const arrow = new Mesh( new ConeGeometry( 0.35, 1.1, 8 ), new MeshBasicMaterial( { color: 0xffd60a, fog: false } ) );
	arrow.geometry.rotateX( - Math.PI / 2 );
	scene.add( me, arrow );

	// Cars: a body, a cabin and the lamps, each one draw for them all.
	const MOST = 40;
	const fleet = [ [ new BoxGeometry( 1.85, 0.75, 4.3 ).translate( 0, 0.75, 0 ), null ], [ new BoxGeometry( 1.65, 0.6, 2.2 ).translate( 0, 1.4, 0.25 ), 0x1c2530 ], [ new BoxGeometry( 1.5, 0.18, 0.1 ).translate( 0, 0.8, 2.16 ), 0xd33a32 ], [ new BoxGeometry( 1.9, 0.45, 2.7 ).translate( 0, 0.35, 0 ), 0x14181e ] ].map( ( [ geometry, colour ] ) => {

		const mesh = new InstancedMesh( geometry, colour === null ? new MeshLambertMaterial() : new MeshLambertMaterial( { color: colour } ), MOST );
		mesh.count = 0; mesh.frustumCulled = false;
		scene.add( mesh );
		return { mesh, own: colour === null };

	} );

	const others = new Map();	// name -> its rider and label
	const m = new Matrix4(), q = new Quaternion(), up = new Vector3( 0, 1, 0 ), at = new Vector3(), one = new Vector3( 1, 1, 1 ), tint = new Color();
	const eye = new Vector3(), look = new Vector3();
	let following = false;

	function ghosts( list ) {

		const seen = new Set();
		list.forEach( ( g, i ) => {

			const key = i + g.name + g.colour;
			seen.add( key );
			let one = others.get( key );
			if ( ! one ) {

				const group = new Group(), body = rider( new Color( g.colour ).getHex(), true ), name = label( g.name, g.colour );
				name.position.y = 2.8;
				group.add( body, name );
				scene.add( group );
				others.set( key, one = { group, name } );

			}
			one.group.position.set( g.x, 0, - g.y );
			one.group.rotation.y = - g.heading;
			one.group.visible = true;

		} );
		for ( const [ key, o ] of others ) if ( ! seen.has( key ) ) o.group.visible = false;
		return others;

	}

	return {

		resize( w, h ) {

			renderer.setSize( w, h, false );
			camera.aspect = w / h;
			camera.updateProjectionMatrix();

		},

		// The lights at `clock` s, the drops from `next` on, and the riders [ { name, colour, x, y, heading } ].
		set( { clock, next, riders, time } ) {

			for ( const lamp of lamps ) lamp.material.color.setHex( LIT[ lightAt( lamp.light, lamp.i, lamp.h, clock ) ] );
			beacons.forEach( ( beacon, i ) => {

				beacon.group.visible = i >= next;
				beacon.material.opacity = i === next ? 0.34 + Math.sin( time / 220 ) * 0.1 : 0.12;

			} );
			ghosts( riders );

		},

		cars( list ) {

			list.slice( 0, MOST ).forEach( ( car, i ) => {

				q.setFromAxisAngle( up, - Math.atan2( car.ux, car.uy ) );
				m.compose( at.set( car.x, 0, - car.y ), q, one );
				for ( const part of fleet ) {

					part.mesh.setMatrixAt( i, m );
					if ( part.own ) part.mesh.setColorAt( i, tint.set( car.taxi ? '#ffd60a' : car.colour ) );

				}

			} );
			for ( const { mesh } of fleet ) {

				mesh.count = Math.min( MOST, list.length );
				mesh.instanceMatrix.needsUpdate = true;
				if ( mesh.instanceColor ) mesh.instanceColor.needsUpdate = true;

			}

		},

		// From behind and above the rider.
		follow( bike, lean, stunned, dt, drop, snap = false ) {

			me.visible = true; arrow.visible = !! drop;
			me.position.set( bike.x, 0, - bike.y );
			me.rotation.set( 0, - bike.heading, - lean * 0.3, 'YXZ' );
			if ( stunned ) me.rotation.z = 1.2;
			const fx = Math.sin( bike.heading ), fz = - Math.cos( bike.heading );
			const back = camera.aspect < 0.8 ? 9.5 : 8;
			at.set( bike.x - fx * back, camera.aspect < 0.8 ? 7 : 5.2, - bike.y - fz * back );
			const k = snap || ! following ? 1 : 1 - Math.exp( - dt * 7 );
			eye.lerp( at, k ); look.lerp( at.set( bike.x + fx * 7, 1, - bike.y + fz * 7 ), snap || ! following ? 1 : 1 - Math.exp( - dt * 12 ) );
			following = true;
			camera.position.copy( eye );
			camera.lookAt( look );
			camera.fov = 62 + Math.max( 0, bike.speed - 9.5 ) * 3;
			camera.near = 0.5;
			camera.updateProjectionMatrix();
			scene.fog.near = 110; scene.fog.far = 330;
			if ( drop ) {

				const a = Math.atan2( drop[ 0 ] - bike.x, drop[ 1 ] - bike.y );
				arrow.position.set( bike.x, 2.9, - bike.y );
				arrow.rotation.y = - a;

			}

		},

		// The whole course from up high, turning slowly; `space` of the screen's height, from the top, to fit it in.
		overview( time, space = 1 ) {

			me.visible = arrow.visible = false;
			following = false;
			const turn = Math.sin( time / 9000 ) * 0.35;
			// (Far enough that the start and every drop are in view.)
			const spots = [ course.start, ...course.drops ], xs = spots.map( p => p[ 0 ] ), ys = spots.map( p => p[ 1 ] );
			const cx = ( Math.min( ...xs ) + Math.max( ...xs ) ) / 2, cy = ( Math.min( ...ys ) + Math.max( ...ys ) ) / 2;
			const reach = Math.max( Math.max( ...xs ) - Math.min( ...xs ), ( Math.max( ...ys ) - Math.min( ...ys ) ) * 0.8, 180 ) / 2 + 40;
			const half = Math.tan( camera.fov * Math.PI / 360 ), away = reach / half / Math.min( camera.aspect, space );
			camera.position.set( cx + Math.sin( turn ) * away * 0.5, away * 0.86, - cy + Math.cos( turn ) * away * 0.5 );
			camera.lookAt( cx, 0, - cy );
			// (Seen from far off, the streets' layers need the depth.)
			camera.near = away * 0.25;
			// (What's above the card, not the screen's middle, holds the course.)
			camera.setViewOffset( 1000 * camera.aspect, 1000, 0, ( 1 - space ) * 500, 1000 * camera.aspect, 1000 );
			scene.fog.near = away * 1.5; scene.fog.far = away * 3;
			for ( const o of others.values() ) o.group.scale.setScalar( away / 90 );
			beacons.forEach( b => b.group.scale.set( 1.6, 1, 1.6 ) );

		},

		ride() {

			camera.clearViewOffset();
			for ( const o of others.values() ) o.group.scale.setScalar( 1 );
			beacons.forEach( b => b.group.scale.set( 1, 1, 1 ) );
			following = false;

		},

		draw() { renderer.render( scene, camera ); },

	};

}
