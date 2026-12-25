import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, Points, PointsMaterial, Vector3 } from 'three';

const CELL = 12;
const tile = x => Math.floor( x / CELL );
const hidden = new Matrix4().makeScale( 0, 0, 0 );
const loss = { signal: 0.16, lamp: 0.13, bench: 0.04, stop: 0.08, hydrant: 0.07 };
// How thick (m, from its middle) each is to someone walking into it; a tree goes by its height.
const THICK = { signal: 0.18, lamp: 0.16, bench: 0.55, stop: 0.1, hydrant: 0.22 };
// How fast (m/s) a car has to be going to bring a grown tree down.
const FELL = 25;
// (What's on the front of the car changes that, and what a hit costs it: workshop-rules.js's power.)
const kept = ( car, share ) => 1 - share * ( car.power?.loss ?? 1 );

// (A material's own copy, with what's been added to its shader: three.js leaves that behind.)
const ownCopy = material => Object.assign( material.clone(), { onBeforeCompile: material.onBeforeCompile, customProgramCacheKey: material.customProgramCacheKey } );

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

// The trees brought down: those that fall into a building aren't drawn from inside it (insides.js).
export const felled = new Set();

function release( piece ) {

	if ( piece.spray ) {

		piece.spray.removeFromParent();
		piece.spray.geometry.dispose();
		piece.spray.material.dispose();
		piece.spray = null;

	}

	if ( piece.body ) {

		piece.body.removeFromParent();
		felled.delete( piece.body );
		for ( const mesh of piece.body.children ) mesh.material.dispose();
		piece.body = null;

	}

}

// onHit( kind ) hears of each one knocked down (smash.js scores it).
export function streetImpacts( group, at, onHit = null ) {

	const grid = new Map(), broken = new Set();
	// `tall`: a tree's height (m), for how it takes a hit.
	function add( e, n, kind, meshes, i, parts, tall = 0 ) {

		const key = `${ tile( e ) },${ tile( n ) }`;
		if ( ! grid.has( key ) ) grid.set( key, [] );
		const thing = { e, n, kind, meshes, i, parts, tall };
		grid.get( key ).push( thing );
		return thing;

	}

	// What stands within `reach` m of a spot, for someone on foot to walk round: hears ( e, n, radius ).
	function near( e, n, reach, hear ) {

		for ( let x = tile( e - reach ); x <= tile( e + reach ); x ++ ) for ( let z = tile( n - reach ); z <= tile( n + reach ); z ++ ) for ( const prop of grid.get( `${ x },${ z }` ) ?? [] ) {

			if ( prop.down || Math.abs( prop.e - e ) > reach || Math.abs( prop.n - n ) > reach ) continue;
			hear( prop.e, prop.n, prop.tall ? 0.18 + prop.tall * 0.012 : THICK[ prop.kind ] ?? 0.18 );

		}

	}

	// A tree driven into. A young one (under 8 m) snaps and goes down ahead of the car, which
	// loses a third of its speed. A grown one stops the car dead, throwing it back a little, and
	// shakes; only a hit at 90 km/h and up brings it down, slowly, over its own foot.
	function tree( prop, car, original ) {

		const fast = Math.abs( car.speed ), grown = prop.tall >= 8;
		if ( grown && fast < ( car.power?.fell ?? FELL ) ) {

			// (Only going toward it: backing away from a tree it's stopped against is free.)
			const h = car.heading * Math.PI / 180;
			const along = ( prop.e - car.east ) * Math.sin( h ) + ( prop.n - car.north ) * Math.cos( h );
			if ( along * Math.sign( car.speed ) <= 0 ) return;
			// Back out of the trunk to just touching it (held on the gas, it would creep through).
			const radius = 0.25 + prop.tall * 0.012;
			const out = car.speed > 0 ? Math.min( 0, along - car.front - radius ) : Math.max( 0, along + car.rear + radius );
			car.east += Math.sin( h ) * out;
			car.north += Math.cos( h ) * out;
			car.speed *= - 0.18;
			// Still shaking from a moment ago: as solid, but no new shake or score.
			if ( prop.shaking ) return;
			prop.shaking = true;
			prop.saved = original.clone();
			// (Its points once: leaning on the gas against it isn't a way to farm them.)
			if ( ! prop.scored ) onHit?.( 'treeStop' );
			prop.scored = true;
			const body = copyOf( prop, original );
			const angle = car.course * Math.PI / 180;
			const direction = new Vector3( - Math.sin( angle ), 0, Math.cos( angle ) );
			broken.add( { prop, original, body, shake: Math.min( 0.09, fast * 0.006 ), axis: new Vector3( direction.z, 0, - direction.x ), age: 0 } );
			return;

		}

		const body = copyOf( prop, original );
		const angle = car.course * Math.PI / 180;
		const direction = new Vector3( - Math.sin( angle ), 0, Math.cos( angle ) ).multiplyScalar( Math.sign( car.speed ) || 1 );
		car.speed *= kept( car, grown ? 0.55 : 0.34 );
		felled.add( body );
		broken.add( { prop, original, body, fall: grown ? 2.4 : 1.1, axis: new Vector3( direction.z, 0, - direction.x ), age: 0 } );
		prop.down = true;
		onHit?.( grown ? 'treeFelled' : 'sapling' );

	}

	function copyOf( prop, original ) {

		setInstance( prop, hidden );
		const body = new Group();
		original.decompose( body.position, body.quaternion, body.scale );
		for ( const { geometry, material } of prop.parts ) {

			const mesh = new Mesh( geometry, ownCopy( material ) );
			// (The tree's own green: foliage.js.)
			const tint = prop.meshes[ 0 ].tintAt?.( prop.i );
			if ( tint ) mesh.material.color.setRGB( ...tint );
			mesh.castShadow = true;
			body.add( mesh );

		}

		group.add( body );
		return body;

	}

	function hit( prop, car, original ) {

		setInstance( prop, hidden );
		const body = new Group();
		original.decompose( body.position, body.quaternion, body.scale );
		for ( const { geometry, material } of prop.parts ) {

			const mesh = new Mesh( geometry, ownCopy( material ) );
			mesh.castShadow = true;
			body.add( mesh );

		}

		group.add( body );
		const angle = car.course * Math.PI / 180;
		const direction = new Vector3( - Math.sin( angle ), 0, Math.cos( angle ) ).multiplyScalar( Math.sign( car.speed ) );
		const axis = new Vector3( direction.z, 0, - direction.x );
		const drag = loss[ prop.kind ] ?? 0.14;
		const travel = Math.min( 12, Math.abs( car.speed ) * ( 0.4 - drag ) );
		car.speed *= kept( car, drag );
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
				const radius = prop.kind === 'bench' ? 0.8 : prop.tall ? 0.25 + prop.tall * 0.012 : 0.22;
				if ( along < - car.rear - radius || along > car.front + radius || Math.abs( de * cos - dn * sin ) > car.width / 2 + radius ) continue;
				prop.meshes[ 0 ].getMatrixAt( prop.i, matrix );
				// (A shaking tree's own copy is hidden while its stand-in sways.)
				if ( prop.saved ) matrix.copy( prop.saved );
				if ( Math.abs( car.y - matrix.elements[ 13 ] ) < 1.25 ) ( prop.tall ? tree : hit )( prop, car, matrix.clone() );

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
			if ( piece.shake !== undefined || piece.fall !== undefined ) {

				// A tree: shaken where it stands, or falling over its foot (faster as it goes), then lying.
				if ( piece.shake !== undefined && age < 1.4 ) {

					original.decompose( body.position, body.quaternion, body.scale );
					body.rotateOnWorldAxis( axis, piece.shake * Math.exp( - age * 3 ) * Math.sin( age * 18 ) );

				} else if ( piece.shake !== undefined ) {

					// Stood again: the real one back in place.
					release( piece );
					setInstance( prop, original );
					prop.shaking = false;
					prop.saved = null;
					broken.delete( piece );

				} else if ( age < piece.fall + dt ) {

					const t = Math.min( 1, age / piece.fall );
					original.decompose( body.position, body.quaternion, body.scale );
					body.rotateOnWorldAxis( axis, Math.PI * 0.47 * t * t );

				}
				if ( piece.fall !== undefined && age >= 20 ) {

					if ( body ) release( piece );
					if ( Math.hypot( car.east - prop.e, car.north - prop.n ) > 150 ) { setInstance( prop, original ); prop.down = false; broken.delete( piece ); }

				}
				continue;

			}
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

	return { add, update, near, dispose: () => broken.forEach( release ) };

}
