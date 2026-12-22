import { DataTexture, DynamicDrawUsage, Euler, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, RGBAFormat, Vector3 } from 'three';

// The dark patch on the road under every car that's near, driving or parked: the sky's light shut out under its
// body, darkest between the wheels, soft at the edge. A phone has no shadow maps, and without one its
// cars hung over the road; on a computer it's there where the sun's shadow isn't (in a tower's shade, on a grey
// day). One draw for the lot. ?carshadows=0 for none.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const REACH = TOUCH ? 90 : 150, MOST = TOUCH ? 160 : 420;

function patch() {

	const W = 32, H = 64, data = new Uint8Array( W * H * 4 );
	const ease = ( a, b, x ) => { const t = Math.min( 1, Math.max( 0, ( x - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };
	for ( let y = 0; y < H; y ++ ) for ( let x = 0; x < W; x ++ ) {

		const u = Math.abs( ( x + 0.5 ) / W * 2 - 1 ), v = Math.abs( ( y + 0.5 ) / H * 2 - 1 );
		// (Square with round corners; the picture's a third wider than the car.)
		const d = Math.pow( Math.pow( u, 5 ) + Math.pow( v, 5 ), 0.2 );
		const under = 1 - ease( 0.5, 0.98, d ), wheels = ( 1 - ease( 0.06, 0.2, Math.abs( u - 0.6 ) ) ) * ( 1 - ease( 0.05, 0.16, Math.abs( v - 0.52 ) ) );
		data[ ( y * W + x ) * 4 + 3 ] = Math.round( 255 * Math.min( 1, under * 0.8 + wheels * 0.35 ) );

	}

	const texture = new DataTexture( data, W, H, RGBAFormat );
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.needsUpdate = true;
	return texture;

}

export function carShadows() {

	if ( new URLSearchParams( location.search ).get( 'carshadows' ) === '0' ) return null;
	const geometry = new PlaneGeometry( 1.32, 1.2 ).rotateX( - Math.PI / 2 );
	const material = new MeshBasicMaterial( { color: 0x05070a, map: patch(), transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: - 3, polygonOffsetUnits: - 4 } );
	const mesh = new InstancedMesh( geometry, material, MOST );
	mesh.name = 'car-shadows';
	mesh.instanceMatrix.setUsage( DynamicDrawUsage );
	mesh.renderOrder = 1;
	mesh.frustumCulled = false;
	mesh.raycast = () => {};
	mesh.count = 0;
	const m = new Matrix4(), v = new Vector3(), q = new Quaternion(), s = new Vector3(), turn = new Euler( 0, 0, 0, 'YXZ' );
	let parked = [], from = null;
	const add = ( e, y, n, heading, pitch, length, width ) => {

		if ( mesh.count >= MOST ) return;
		mesh.setMatrixAt( mesh.count ++, m.compose( v.set( - e, y + 0.05, n ), q.setFromEuler( turn.set( - pitch, - heading, 0 ) ), s.set( width, 1, length ) ) );

	};

	return {
		mesh,
		// Each frame: under the traffic (traffic.js's cars), and the parked cars (models.js's squares of them),
		// which are looked through again only as the camera's moved on. more: [ { squares, dx, dy } ], the
		// parked cars of the squares past a built place's first (dress.js), in their own metres.
		update( camera, cars = [], squares = [], more = [] ) {

			const east = - camera.x, north = camera.z;
			if ( ! from || Math.hypot( from.x - camera.x, from.z - camera.z ) > 8 || from.squares !== squares.length || from.more !== more.length ) {

				from = { x: camera.x, z: camera.z, squares: squares.length, more: more.length };
				parked = [];
				for ( const { squares: list, dx, dy } of [ { squares, dx: 0, dy: 0 }, ...more ] ) for ( const square of list ) {

					if ( Math.max( Math.abs( square.x - dx - camera.x ), Math.abs( square.z + dy - camera.z ) ) > REACH + square.half ) continue;
					square.list.forEach( ( [ le, y, ln, heading, , size = 1, pitch = 0 ], i ) => {

						const e = le + dx, n = ln + dy;
						const far = Math.hypot( e - east, n - north );
						if ( far < REACH ) parked.push( { far, e, y, n, heading, pitch, size, square, i } );

					} );

				}

				parked.sort( ( a, b ) => a.far - b.far );

			}

			mesh.count = 0;
			for ( const car of cars ) {

				if ( ! car.on ) continue;
				const thrown = car.knocked;
				if ( thrown ) { if ( thrown.position.y - thrown.floor < 0.6 ) add( - thrown.position.x, thrown.floor, thrown.position.z, car.heading, 0, car.length, car.width ); } else add( car.e, car.y, car.n, car.heading, car.pitch ?? 0, car.length, car.width );

			}

			for ( const p of parked ) if ( ! p.square.gone?.[ p.i ]?.down ) add( p.e, p.y, p.n, p.heading, p.pitch, 4.5 * p.size, 1.85 * p.size );
			mesh.visible = mesh.count > 0;
			mesh.instanceMatrix.needsUpdate = true;

		},
	};

}
