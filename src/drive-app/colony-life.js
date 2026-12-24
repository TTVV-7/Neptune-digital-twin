import {
	AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, LatheGeometry,
	Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Sprite, SpriteMaterial, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { partOf } from './rides/art.js';
import { glowTexture, shadeTexture } from './base-life.js';
import { DEPOSITS, DISTRICTS, HQ, PLOTS, QUARRY, ROCKS, cellMiddle } from './colony-rules.js';

// What stands and moves about your Mars colony (docs/world-drive.md, "The Mars colony's look"): stones
// on the plain, the ore rocks' shape, soft shadows under what moves, dust, and the cargo ship that
// comes down on its pad now and then. All for looks: nothing here changes what the colony makes.
//
// Everything's in the colony's own frame: x east, y up, z south, in metres from the lander.

// The same every time.
const random = seed => () => {

	seed = Math.imul( seed ^ seed >>> 15, 0x2c1b3c6d ) + 0x9e3779b9 | 0;
	const t = Math.imul( seed ^ seed >>> 12, 0x297a2d39 );
	return ( ( t ^ t >>> 15 ) >>> 0 ) / 0x100000000;

};

// A stone about 1 m across, its faces cut flat, dust lying on its top; ore: rusty veins through it.
export function chisel( { seed = 5, detail = 2, cuts = 13, ore = false } = {} ) {

	const next = random( seed );
	const geometry = new IcosahedronGeometry( 0.56, detail );
	const planes = Array.from( { length: cuts }, () => {

		const n = new Vector3( next() * 2 - 1, next() * 1.7 - 0.7, next() * 2 - 1 ).normalize();
		return { n, d: 0.3 + 0.17 * next() };

	} );
	const p = geometry.attributes.position, v = new Vector3();
	for ( let i = 0; i < p.count; i ++ ) {

		v.fromBufferAttribute( p, i );
		for ( const { n, d } of planes ) {

			const over = v.dot( n ) - d;
			if ( over > 0 ) v.addScaledVector( n, - over );

		}
		p.setXYZ( i, v.x, v.y, v.z );

	}

	geometry.deleteAttribute( 'normal' );
	geometry.deleteAttribute( 'uv' );
	geometry.computeVertexNormals();
	const normal = geometry.attributes.normal;
	const colours = new Float32Array( p.count * 3 );
	const dust = new Color( 0xb9703f ), dark = new Color( 0x4d2a1e ), pale = new Color( 0x7d4a33 ), vein = new Color( 0xff9a2e ), tint = new Color();
	for ( let i = 0; i < p.count; i += 3 ) {

		v.fromBufferAttribute( p, i ).add( new Vector3().fromBufferAttribute( p, i + 1 ) ).add( new Vector3().fromBufferAttribute( p, i + 2 ) ).divideScalar( 3 );
		const up = normal.getY( i );
		// (Beds of rock, leaning; the dust settled on what faces up.)
		const bed = Math.sin( ( v.y + v.x * 0.35 ) * 26 ) * 0.5 + 0.5;
		tint.lerpColors( dark, pale, bed * 0.75 + next() * 0.25 ).lerp( dust, Math.min( 1, Math.max( 0, ( up - 0.35 ) * 1.9 ) ) );
		if ( ore && Math.abs( Math.sin( v.x * 7 + v.z * 5 - v.y * 6 ) ) < 0.13 ) tint.lerp( vein, 0.8 );
		for ( let k = 0; k < 3; k ++ ) tint.toArray( colours, ( i + k ) * 3 );

	}

	geometry.setAttribute( 'color', new BufferAttribute( colours, 3 ) );
	return geometry;

}

// A part of some art as one geometry, its materials' colours in its vertices. turn: about Y.
export function baked( art, name, { scale = 1, turn = Math.PI } = {} ) {

	const part = partOf( art, name );
	if ( ! part ) return null;
	part.updateMatrixWorld( true );
	const place = new Matrix4().makeRotationY( turn ).scale( new Vector3().setScalar( scale ) );
	const pieces = [], v = new Vector3(), m = new Matrix4();
	part.traverse( child => {

		if ( ! child.isMesh ) return;
		m.multiplyMatrices( place, child.matrixWorld );
		const { position: from, normal: facing } = child.geometry.attributes, index = child.geometry.index;
		const n = index?.count ?? from.count;
		const position = new Float32Array( n * 3 ), normal = new Float32Array( n * 3 ), color = new Float32Array( n * 3 );
		for ( let i = 0; i < n; i ++ ) {

			const at = index ? index.getX( i ) : i;
			v.fromBufferAttribute( from, at ).applyMatrix4( m ).toArray( position, i * 3 );
			v.fromBufferAttribute( facing, at ).transformDirection( m ).toArray( normal, i * 3 );
			child.material.color.toArray( color, i * 3 );

		}
		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
		geometry.setAttribute( 'color', new BufferAttribute( color, 3 ) );
		pieces.push( geometry );

	} );
	return pieces.length ? mergeGeometries( pieces ) : null;

}

const _m = new Matrix4(), _q = new Quaternion(), _p = new Vector3(), _s = new Vector3(), _x = new Vector3(), _y = new Vector3(), _z = new Vector3();

// Which way shadows fall in the colony's frame, and how long one is of something 1 m tall: setSun's.
export const fall = { east: 0.8, north: 0.6, long: 1.5 };
export function setSun( { x, y, z } ) {

	const flat = Math.hypot( x, z ) || 1;
	Object.assign( fall, { east: - x / flat, north: z / flat, long: Math.min( 4, flat / Math.max( y, 0.1 ) ) } );

}

// Soft shadows on the ground of things that move or stand out of the shadow picture's reach.
export function createShades( count, opacity = 0.62 ) {

	const geometry = new PlaneGeometry( 1, 1 ).rotateX( - Math.PI / 2 ).translate( 0, 0, - 0.46 );
	const mesh = new InstancedMesh( geometry, new MeshBasicMaterial( { map: shadeTexture(), color: 0x1c0a04, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 4 } ), count );
	mesh.frustumCulled = false;
	mesh.renderOrder = 1;
	mesh.userData.noShadow = true;
	return {
		mesh,
		// lean: the ground's rise a metre east and north (so it lies on a slope).
		put( i, x, y, z, tall, wide, lean = null ) {

			_z.set( - fall.east, 0, fall.north );
			_y.set( - ( lean?.[ 0 ] ?? 0 ), 1, lean?.[ 1 ] ?? 0 ).normalize();
			_z.addScaledVector( _y, - _z.dot( _y ) ).normalize();
			_x.crossVectors( _y, _z );
			_m.makeBasis( _x, _y, _z ).scale( _s.set( wide * 1.55, 1, tall * fall.long ) ).setPosition( x, y + 0.06, z );
			mesh.setMatrixAt( i, _m );

		},
		hide( i ) {

			mesh.setMatrixAt( i, _m.makeScale( 0, 0, 0 ) );

		},
	};

}

// Dust: puffs that swell, drift out and thin. `count` at most at a time, the oldest going first.
export function createDust( map, count = 48 ) {

	const group = new Group();
	group.name = 'mars-colony-dust';
	const puffs = Array.from( { length: count }, () => {

		const sprite = new Sprite( new SpriteMaterial( { map, color: 0xc98a58, transparent: true, opacity: 0, depthWrite: false } ) );
		sprite.visible = false;
		group.add( sprite );
		return { sprite, age: 1, life: 1, v: new Vector3(), size: 1, strong: 0 };

	} );
	let next = 0;
	return {
		group,
		puff( x, y, z, { size = 2, out = [ 0, 0, 0 ], life = 2, strong = 0.5 } = {} ) {

			const one = puffs[ next ++ % count ];
			one.sprite.position.set( x, y, z );
			one.v.set( ...out );
			one.sprite.material.rotation = next * 1.7;
			Object.assign( one, { age: 0, life, size, strong } );

		},
		// A ring of it, thrown out along the ground.
		ring( x, y, z, { size = 3, speed = 5, n = 12, life = 2, strong = 0.5, from = 1 } = {} ) {

			for ( let i = 0; i < n; i ++ ) {

				const a = ( i + Math.random() ) / n * Math.PI * 2;
				this.puff( x + Math.cos( a ) * from, y + size * 0.25, z + Math.sin( a ) * from, { size: size * ( 0.7 + Math.random() * 0.6 ), out: [ Math.cos( a ) * speed, 0.4 + Math.random() * 0.8, Math.sin( a ) * speed ], life: life * ( 0.7 + Math.random() * 0.6 ), strong } );

			}

		},
		update( dt ) {

			for ( const one of puffs ) {

				one.age += dt;
				const k = one.age / one.life;
				one.sprite.visible = k < 1;
				if ( k >= 1 ) continue;
				one.sprite.position.addScaledVector( one.v, dt );
				one.v.multiplyScalar( Math.exp( - dt * 1.3 ) );
				one.sprite.scale.setScalar( one.size * ( 0.6 + 1.7 * Math.sqrt( k ) ) );
				one.sprite.material.opacity = one.strong * Math.min( 1, k * 8 ) * ( 1 - k ) ** 1.4;

			}

		},
	};

}

// Whether ( east, north ) is `gap` m clear of every plot, building, street and deposit, and of the lander.
export function clearOf( places, roads, { plots = true } = {} ) {

	const spots = [ ...places, ...plots ? [ ...PLOTS.map( one => cellMiddle( one.x, one.y ) ), ...DEPOSITS.flatMap( one => one.cells.map( ( [ x, y ] ) => cellMiddle( x, y ) ) ) ] : [] ];
	const ways = roads.flatMap( ( { points } ) => points.flatMap( ( p, i ) => i ? [ 0, 0.25, 0.5, 0.75 ].map( k => [ points[ i - 1 ][ 0 ] + ( p[ 0 ] - points[ i - 1 ][ 0 ] ) * k, points[ i - 1 ][ 1 ] + ( p[ 1 ] - points[ i - 1 ][ 1 ] ) * k ] ) : [ p ] ) );
	return ( east, north, gap, road = gap ) => Math.hypot( east, north ) > HQ.reach + gap - 6.5
		&& ! spots.some( one => Math.hypot( one.east - east, one.north - north ) < 6.5 + gap )
		&& ! ways.some( ( [ e, n ] ) => Math.hypot( e - east, n - north ) < road + 3 );

}

// Small stones all over the plain, off the streets and plots, and in the quarry; low enough to drive over.
export function scatterStones( material, clear, groundAt, phone ) {

	const next = random( 77 ), spots = [];
	for ( let i = 0; i < ( phone ? 700 : 1800 ); i ++ ) {

		// (In drifts: some patches thick with them, some bare.)
		const east = ( next() * 2 - 1 ) * 205, north = ( next() * 2 - 1 ) * 205, size = 0.18 + 0.75 * next() ** 3, turn = next() * 6.28;
		if ( Math.sin( east / 17 + 2 ) + Math.sin( north / 13 + east / 40 ) < - 0.35 || ! clear( east, north, 1.5 ) ) continue;
		spots.push( { east, north, size, turn } );

	}
	// (And round the quarry, thicker.)
	for ( let i = 0; i < ( phone ? 220 : 550 ); i ++ ) {

		const a = next() * 6.28, r = QUARRY.radius * 1.15 * Math.sqrt( next() );
		spots.push( { east: QUARRY.east + Math.sin( a ) * r, north: QUARRY.north + Math.cos( a ) * r, size: 0.18 + 0.8 * next() ** 3, turn: a * 9 } );

	}
	const mesh = new InstancedMesh( chisel( { seed: 9, detail: phone ? 0 : 1, cuts: 8 } ), material, Math.max( 1, spots.length ) );
	mesh.count = spots.length;
	mesh.name = 'mars-colony-stones';
	const Y = new Vector3( 0, 1, 0 );
	spots.forEach( ( { east, north, size, turn }, i ) => mesh.setMatrixAt( i, _m.compose( _p.set( east, groundAt( east, north ) + size * 0.16, - north ), _q.setFromAxisAngle( Y, turn ), _s.set( size, size * 0.8, size * 1.1 ) ) ) );
	mesh.computeBoundingSphere();
	return mesh;

}

// Where the cargo ship's pad is: the nearest clear ground to the lander, north of it if there is any
// ( the overhead view looks north), or null in a colony with no room.
export const PAD = 11;
export function padSpot( places, roads ) {

	const clear = clearOf( places, roads );
	let best = null, least = Infinity;
	for ( let r = 58; r <= 190; r += 8 ) for ( let i = 0; i < 36; i ++ ) {

		const a = i / 36 * Math.PI * 2, east = Math.sin( a ) * r, north = Math.cos( a ) * r;
		// (Not where you come in, 85 m south of the lander.)
		if ( Math.max( Math.abs( east ), Math.abs( north ) ) > 192 || Math.hypot( east, north + 85 ) < 40 ) continue;
		const cost = r + ( 1 - Math.cos( a ) ) * 45;
		if ( cost >= least || ! clear( east, north, PAD + 2, PAD ) ) continue;
		if ( ROCKS.some( one => Math.hypot( one.east - east, one.north - north ) < PAD + 5 ) || DISTRICTS.some( one => one.id !== 'flat' && Math.hypot( cellMiddle( one.x, one.y ).east - east, cellMiddle( one.x, one.y ).north - north ) < PAD + 9 ) ) continue;
		least = cost;
		best = { east, north };

	}
	return best;

}

// The cargo ship: down on its pad with a plume and a cloud of dust, there a while, and off again.
const STAY = { down: 13, there: 70, up: 11, away: 46 };
const ROUND = STAY.down + STAY.there + STAY.up + STAY.away;
export function createCargoShip( { shaded, dust, onStill } ) {

	const model = new Group();
	model.name = 'mars-colony-cargo-ship';
	const ship = new Group();
	model.add( ship );
	const steel = shaded( new MeshStandardMaterial( { color: 0xe4e0d8, roughness: 0.42, metalness: 0.25 } ) );
	const tile = shaded( new MeshStandardMaterial( { color: 0x2a2523, roughness: 0.8 } ) );
	const trim = shaded( new MeshStandardMaterial( { color: 0xe2661a, roughness: 0.5 } ) );
	const iron = shaded( new MeshStandardMaterial( { color: 0x6e7078, roughness: 0.5, metalness: 0.5 } ) );
	const lathe = ( points, material, n = 36 ) => new Mesh( new LatheGeometry( points.map( ( [ r, y ] ) => new Vector2( r, y ) ), n ), material );
	ship.add(
		lathe( [ [ 2.1, 2.6 ], [ 3.1, 2.8 ], [ 3.5, 3.5 ], [ 3.55, 4.4 ] ], tile ),
		lathe( [ [ 3.55, 4.4 ], [ 3.5, 9.6 ] ], steel ),
		lathe( [ [ 3.56, 9.6 ], [ 3.56, 10.5 ] ], trim ),
		lathe( [ [ 3.5, 10.5 ], [ 3.35, 12 ], [ 2.95, 13.6 ], [ 2.2, 15.2 ], [ 1.2, 16.4 ], [ 0.5, 16.85 ], [ 0, 16.95 ] ], steel ),
	);
	const add = ( geometry, material, x, y, z, turn = 0, lean = 0 ) => {

		const mesh = new Mesh( geometry, material );
		mesh.position.set( x, y, z );
		mesh.rotation.set( lean, turn, 0, 'YXZ' );
		ship.add( mesh );
		return mesh;

	};
	const plank = ( w, h, d ) => new CylinderGeometry( w / Math.SQRT2, w / Math.SQRT2, h, 4 ).rotateY( Math.PI / 4 ).scale( 1, 1, d / w );
	// Seams round it, the cargo door with its orange frame, and a row of small windows.
	for ( const y of [ 6.1, 7.9 ] ) ship.add( lathe( [ [ 3.56, y - 0.04 ], [ 3.56, y + 0.04 ] ], iron ) );
	add( plank( 2.7, 3.1, 0.3 ), trim, 0, 6.3, 3.42 );
	add( plank( 2.3, 2.7, 0.34 ), tile, 0, 6.3, 3.46 );
	const lit = new MeshBasicMaterial( { color: 0xffdca0 } );
	for ( let i = 0; i < 5; i ++ ) {

		const a = ( i - 2 ) * 0.24;
		add( new CylinderGeometry( 0.27, 0.27, 0.16, 14 ).rotateX( Math.PI / 2 ), lit, Math.sin( a ) * 3.18, 12.7, Math.cos( a ) * 3.18, a, - 0.24 );

	}
	// Legs and engines.
	for ( let i = 0; i < 4; i ++ ) {

		const a = ( i + 0.5 ) * Math.PI / 2, x = Math.sin( a ), z = Math.cos( a );
		add( new CylinderGeometry( 0.2, 0.26, 4.4, 8 ), iron, x * 4.05, 2.2, z * 4.05, a, - 0.62 );
		add( new CylinderGeometry( 0.16, 0.16, 2.9, 8 ), iron, x * 3.95, 1.5, z * 3.95, a, - 1.2 );
		add( new CylinderGeometry( 0.85, 1, 0.24, 14 ), iron, x * 5.3, 0.42, z * 5.3 );
		add( plank( 0.34, 3.4, 2.1 ), trim, x * 3.95, 4.9, z * 3.95, a );
		add( new CylinderGeometry( 0.34, 0.75, 1.15, 16, 1, true ), tile, x * 1.25, 2.1, z * 1.25 ).material.side = DoubleSide;

	}
	// The plume: hot at the bells, thinning to nothing (added to what's behind it).
	const flames = new Group();
	const flame = ( r, long, hot, cool ) => {

		const geometry = new CylinderGeometry( r, r * 0.35, long, 20, 8, true ).translate( 0, - long / 2, 0 );
		const p = geometry.attributes.position, colours = new Float32Array( p.count * 3 ), a = new Color( hot ), b = new Color( cool ), c = new Color();
		for ( let i = 0; i < p.count; i ++ ) {

			const k = - p.getY( i ) / long;
			c.lerpColors( a, b, Math.min( 1, k * 1.6 ) ).multiplyScalar( ( 1 - k ) ** 1.5 ).toArray( colours, i * 3 );

		}
		geometry.setAttribute( 'color', new BufferAttribute( colours, 3 ) );
		const mesh = new Mesh( geometry, new MeshBasicMaterial( { vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide } ) );
		mesh.userData.noShadow = true;
		flames.add( mesh );

	};
	flame( 1.9, 13, 0xffb060, 0xff5a10 );
	flame( 1.1, 8, 0xffffff, 0xffc070 );
	const glare = new Sprite( new SpriteMaterial( { map: glowTexture(), color: 0xffb468, transparent: true, blending: AdditiveBlending, depthWrite: false } ) );
	glare.scale.setScalar( 17 );
	glare.userData.noShadow = true;
	flames.add( glare );
	flames.position.y = 1.7;
	ship.add( flames );
	const shade = createShades( 1, 0.6 );
	model.add( shade.mesh );

	let clock = ROUND - 5, still = null, puffed = 0;
	return {
		model,
		// Whether it's standing on its pad (then its shadow's in the shadow picture).
		get still() {

			return still === true;

		},
		// An order's been filled: off it goes with the cargo, or down it comes for it.
		call() {

			if ( clock >= STAY.down && clock < STAY.down + STAY.there ) clock = STAY.down + STAY.there;
			else if ( clock >= ROUND - STAY.away ) clock = 0;

		},
		update( dt, near ) {

			clock = ( clock + dt ) % ROUND;
			let high = 0, burn = 1;
			if ( clock < STAY.down ) {

				// (Fast, then slower and slower, onto its legs.)
				const left = 1 - clock / STAY.down;
				high = 330 * left ** 2.4;

			} else if ( clock < STAY.down + STAY.there ) burn = 0;
			else if ( clock < STAY.down + STAY.there + STAY.up ) {

				const k = ( clock - STAY.down - STAY.there ) / STAY.up;
				high = 420 * k ** 2.6;

			} else high = - 1;
			ship.visible = high >= 0;
			ship.position.y = Math.max( 0, high ) + 0.05;
			flames.visible = burn > 0;
			if ( burn ) {

				const flick = 0.9 + Math.random() * 0.2;
				flames.scale.set( flick, 0.85 + Math.random() * 0.3, flick );

			}
			const stands = high >= 0 && ! burn;
			if ( stands !== still ) {

				still = stands;
				onStill();

			}
			if ( stands || high < 0 || high > 90 ) shade.hide( 0 );
			else shade.put( 0, fall.east * fall.long * high, 0, - fall.north * fall.long * high, 17, 3.6 + high * 0.02 );
			shade.mesh.instanceMatrix.needsUpdate = true;
			// Dust, blown out along the ground by the plume.
			puffed -= dt;
			if ( near && burn && high >= 0 && high < 34 && puffed < 0 ) {

				puffed = 0.12;
				const { x, y, z } = model.position;
				dust.ring( x, y, z, { n: 5, size: 4.5, speed: 15 - high * 0.25, from: 4 + high * 0.05, life: 2.6, strong: 0.5 * ( 1 - high / 40 ) } );

			}

		},
	};

}

// What stands about the colony, clear of every plot, building and street: base-life.js's props.
export function propsFor( places, clear, pad ) {

	const props = [];
	const stand = ( kind, east, north, heading, gap ) => clear( east, north, gap, gap ) && props.push( { kind, at: [ east, north ], heading } );
	stand( 'mast', - 27.5, 27.5, 0, 2.5 );
	for ( const e of [ - 1, 1 ] ) for ( const n of [ - 1, 1 ] ) stand( 'flood', e * 19.5, n * 19.5, ( Math.atan2( - e, - n ) * 180 / Math.PI + 360 ) % 360, 0.4 );
	stand( 'crates', 27, 28, 40, 2 );
	stand( 'spool', - 27, - 28.5, 70, 1.5 );
	stand( 'tanks', 28, - 29, 45, 3 );
	for ( let i = 0; i < 16; i ++ ) {

		const a = ( i + 0.5 ) / 16 * Math.PI * 2;
		props.push( { kind: 'marker', at: [ Math.sin( a ) * ( HQ.reach + 0.8 ), Math.cos( a ) * ( HQ.reach + 0.8 ) ], heading: 0 } );

	}
	// (Crates by the stores.)
	places.forEach( ( { k, x, y }, i ) => {

		if ( ! [ 'yard', 'rack', 'warehouse', 'workshop', 'habitat', 'lab' ].includes( k ) ) return;
		const { east, north } = cellMiddle( x, y );
		props.push( { kind: 'crate', at: [ east + 6.7, north + 6.7 ], heading: i * 67 % 360 } );

	} );
	if ( pad ) {

		for ( let i = 0; i < 12; i ++ ) {

			const a = i / 12 * Math.PI * 2;
			props.push( { kind: 'marker', at: [ pad.east + Math.sin( a ) * ( PAD - 0.5 ), pad.north + Math.cos( a ) * ( PAD - 0.5 ) ], heading: 0 } );

		}
		props.push( { kind: 'crates', at: [ pad.east + PAD + 2, pad.north - 3 ], heading: 20 }, { kind: 'tanks', at: [ pad.east + PAD + 3, pad.north + 5 ], heading: 0 } );

	}
	return props;

}
