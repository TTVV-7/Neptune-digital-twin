import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, Points, PointsMaterial, Vector3 } from 'three';

const CELL = 12;
const tile = x => Math.floor( x / CELL );
const hidden = new Matrix4().makeScale( 0, 0, 0 );
const loss = { signal: 0.16, lamp: 0.13, bench: 0.04, stop: 0.08, hydrant: 0.07 };

function setInstance( prop, matrix ) {

	for ( const mesh of prop.meshes ) {

		mesh.setMatrixAt( prop.i, matrix );
		mesh.instanceMatrix.addUpdateRange( prop.i * 16, 16 );
		mesh.instanceMatrix.needsUpdate = true;

	}

}

// A looping fountain at the broken pipe, independent of the flying hydrant.
function fountain( position ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( new Float32Array( 48 * 3 ), 3 ) );
	const spray = new Points( geometry, new PointsMaterial( { color: 0xbceeff, size: 0.11, transparent: true, depthWrite: false } ) );
	spray.position.copy( position );
	spray.frustumCulled = false;
	return spray;

}

function splash( spray, age ) {

	const points = spray.geometry.attributes.position;
	for ( let i = 0; i < points.count; i ++ ) {

		const t = ( age + i / points.count ) % 1;
		const r = t * ( 0.4 + i % 5 * 0.25 );
		points.setXYZ( i, Math.cos( i * 2.4 ) * r, 11 * t * ( 1 - t ), Math.sin( i * 2.4 ) * r );

	}

	points.needsUpdate = true;
	spray.material.opacity = Math.min( 1, 3 - age );

}

function release( piece ) {

	if ( piece.spray ) {

		piece.spray.removeFromParent();
		piece.spray.geometry.dispose();
		piece.spray.material.dispose();
		piece.spray = null;

	}

	if ( piece.body ) {

		piece.body.removeFromParent();
		for ( const mesh of piece.body.children ) mesh.material.dispose();
		piece.body = null;

	}

}

// onHit( kind ) hears of each one knocked down (smash.js scores it).
export function streetImpacts( group, at, onHit = null ) {

	const grid = new Map(), broken = new Set();
	function add( e, n, kind, meshes, i, parts ) {

		const key = `${ tile( e ) },${ tile( n ) }`;
		if ( ! grid.has( key ) ) grid.set( key, [] );
		grid.get( key ).push( { e, n, kind, meshes, i, parts } );

	}

	function hit( prop, car, original ) {

		setInstance( prop, hidden );
		const body = new Group();
		original.decompose( body.position, body.quaternion, body.scale );
		for ( const { geometry, material } of prop.parts ) {

			const mesh = new Mesh( geometry, material.clone() );
			mesh.castShadow = true;
			body.add( mesh );

		}

		group.add( body );
		const angle = car.course * Math.PI / 180;
		const direction = new Vector3( - Math.sin( angle ), 0, Math.cos( angle ) ).multiplyScalar( Math.sign( car.speed ) );
		const axis = new Vector3( direction.z, 0, - direction.x );
		const drag = loss[ prop.kind ] ?? 0.14;
		const travel = Math.min( 12, Math.abs( car.speed ) * ( 0.4 - drag ) );
		car.speed *= 1 - drag;
		const spray = prop.kind === 'hydrant' ? fountain( body.position ) : null;
		if ( spray ) group.add( spray );
		broken.add( { prop, original, body, spray, axis, direction, travel, age: 0 } );
		prop.down = true;
		onHit?.( prop.kind );

	}

	const matrix = new Matrix4();
	function collide( car, east, north ) {

		const angle = car.heading * Math.PI / 180;
		const sin = Math.sin( angle ), cos = Math.cos( angle );
		const reach = Math.hypot( Math.max( car.front, car.rear ), car.width / 2 ) + 1;
		for ( let x = tile( east - reach ); x <= tile( east + reach ); x ++ ) for ( let z = tile( north - reach ); z <= tile( north + reach ); z ++ ) {

			const nearby = grid.get( `${ x },${ z }` );
			if ( ! nearby ) continue;
			for ( const prop of nearby ) {

				if ( prop.down ) continue;
				const de = prop.e - east, dn = prop.n - north;
				const along = de * sin + dn * cos;
				const radius = prop.kind === 'bench' ? 0.8 : 0.22;
				if ( along < - car.rear - radius || along > car.front + radius || Math.abs( de * cos - dn * sin ) > car.width / 2 + radius ) continue;
				prop.meshes[ 0 ].getMatrixAt( prop.i, matrix );
				if ( Math.abs( car.y - matrix.elements[ 13 ] ) < 1.25 ) hit( prop, car, matrix.clone() );

			}

		}

	}

	function update( car, dt, east, north ) {

		if ( car.active && Math.abs( car.speed ) > 0.5 ) {

			// Sample the swept footprint, skipping jumps across town on reset.
			const distance = Math.hypot( car.east - east, car.north - north );
			const steps = distance > 30 ? 1 : Math.max( 1, Math.ceil( distance ) );
			for ( let i = 1; i <= steps; i ++ ) collide( car, east + ( car.east - east ) * i / steps, north + ( car.north - north ) * i / steps );

		}

		for ( const piece of broken ) {

			const { prop, body, original, direction, travel, axis, spray } = piece;
			const age = piece.age += dt;
			if ( age >= 20 ) {

				if ( body ) release( piece );
				if ( Math.hypot( car.east - prop.e, car.north - prop.n ) > 150 ) {

					setInstance( prop, original );
					prop.down = false;
					broken.delete( piece );

				}
				continue;

			}

			if ( spray && spray.visible ) {

				if ( age < 3 ) splash( spray, age );
				else spray.visible = false;

			}

			if ( age - dt < 1 ) {

				const t = Math.min( age, 1 );
				original.decompose( body.position, body.quaternion, body.scale );
				body.position.addScaledVector( direction, travel * t * ( 2 - t ) );
				body.rotateOnWorldAxis( axis, Math.PI / 2 * t );
				body.position.y = at( - body.position.x, body.position.z ) + 0.18 + 4 * t * ( 1 - t );

			}

			if ( age > 18 ) for ( const mesh of body.children ) {

				if ( ! mesh.material.transparent ) {

					mesh.material.transparent = true;
					mesh.material.depthWrite = false;
					mesh.material.needsUpdate = true;
					mesh.castShadow = false;

				}
				mesh.material.opacity = ( 20 - age ) / 2;

			}

		}

	}

	return { add, update, dispose: () => broken.forEach( release ) };

}
