import { BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';

// Two thin streams of light off a car's back corners while it's in the air (drive-fx.js makes one
// for every ride): a white line in a glow of the ride's colour, drawn out along the way each corner
// went, so a flip or a spin leaves a twist. They start at the ramp's lip, but only once it has been
// up for SHOW_AFTER s: kerbs and bumps leave none. Landed, no more is laid and what's there fades.
//
// One mesh for both, its buffers made once and written in place, and sent only while there's any to
// see. Each line is turned to face the camera in the vertex shader, so it's never seen edge on.
//
// Supersonic and on the ground, the same two lines come off the outer edges of its rear tyres instead,
// short (TYRE.length m, however fast it goes) and thinner, as Rocket League's are.

// Points kept a line, one every STEP s, each gone after LIFE s.
const POINTS = 52;
const STEP = 1 / 50;
const LIFE = 0.95;
const SHOW_AFTER = 0.22;
// How long they take to come up (s).
const EASE = 0.12;
// Slower than this (m/s) they thin out: hopping on the spot leaves next to nothing.
const SLOW = 7;
// Half the width of the glow (m) for a car 1.8 m wide, and the line's own share of that.
const HALF = 0.15;
// The supersonic marks off the tyres: how long (m), the longest a point lasts (s), their width against
// a jump's, how high off the ground and how far out from the middle of the tyre (m). Anything narrower than
// `bike` m has them `apart` m either side of its one wheel, clear of the booster's flame.
const TYRE = { length: 5, life: 0.3, wide: 0.7, up: 0.14, out: 0.14, bike: 1.1, apart: 0.34 };
// Across a line: [ -1 to 1, how strong, 1 white or 0 the ride's colour ].
const ACROSS = [ [ - 1, 0, 0 ], [ - 0.45, 0.6, 0 ], [ - 0.16, 1, 1 ], [ 0.16, 1, 1 ], [ 0.45, 0.6, 0 ], [ 1, 0, 0 ] ];
const ROW = ACROSS.length;
// Nearer the camera than this (m) they fade out, so one passing it doesn't fill the picture.
const NEAR = [ 1.2, 5 ];
// And from this near (m) they get no wider in the picture, so they stay thin streams.
const THIN = 9;

// How high off the ground (m) its back corners are looked for, in turn: about where a bumper is. Not a share of
// its height: an ice cream van's is mostly the cone on its roof. No more than LOWER of its height, though.
const LEVELS = [ 0.6, 0.5, 0.72, 0.4, 0.9, 1.2, 1.6 ];
const LOWER = 0.48;
// Lower still (shares of its height), only for what has nothing back there higher up: a scooter's back wheel.
const LOW = [ 0.24, 0.16, 0.1 ];

const _dir = new Vector3();
const _into = new Matrix4();
const _matrix = new Matrix4();
const _p = new Vector3();

// Where a ride's back corners really are, in its pivot's frame: [ left, right ], each { x, y, z }, or null with
// nothing to see there. Its box won't do: it's as wide as its mirrors, a blade or its fenders, and as long as a
// spoiler, and a rounded tail's corners are well inside it. The body's cut across at one height after another, and
// a corner is the point furthest out and back at once, each side's its own (a ladder or a hose is on one). `scale`:
// the pivot's own; `body`: what's in it to look at (its boat, say, not the car hidden while it's one).
export function backCorners( pivot, scale = 1, body = pivot ) {

	const shapes = [];
	const box = { wide: 0, front: Infinity, back: - Infinity, top: - Infinity };
	pivot.updateWorldMatrix( true, false );
	pivot.updateMatrixWorld( true );
	_into.copy( pivot.matrixWorld ).invert();
	body.traverseVisible( mesh => {

		const at = mesh.geometry?.attributes?.position;
		// (Glows and glass sheets round it aren't its body, nor what's not in triangles.)
		if ( ! mesh.isMesh || mesh.isInstancedMesh || ! at || [ mesh.material ].flat().every( m => m.transparent || m.visible === false ) ) return;
		_matrix.multiplyMatrices( _into, mesh.matrixWorld );
		const points = new Float32Array( at.count * 3 );
		for ( let i = 0; i < at.count; i ++ ) {

			// (As drawn: the pickup's is a model with bones, far from where its points alone would be.)
			mesh.getVertexPosition( i, _p ).applyMatrix4( _matrix ).toArray( points, i * 3 );
			box.wide = Math.max( box.wide, Math.abs( _p.x ) * 2 );
			box.front = Math.min( box.front, _p.z );
			box.back = Math.max( box.back, _p.z );
			box.top = Math.max( box.top, _p.y );

		}

		shapes.push( { points, index: mesh.geometry.index, count: mesh.geometry.index?.count ?? at.count } );

	} );
	if ( ! shapes.length ) return null;
	// (Only its back quarter: not what's wide further forward.)
	const from = box.back - ( box.back - box.front ) * 0.28;
	const cuts = [ ...LEVELS.map( up => Math.min( up / scale, box.top * LOWER ) ), ...LOW.map( share => share * box.top ) ]
		.map( y => ( { y, sides: [ 0, 1 ].map( () => ( { best: - Infinity, x: 0, z: 0 } ) ) } ) );
	for ( const { points, index, count } of shapes ) for ( let i = 0; i + 2 < count; i += 3 ) for ( let k = 0; k < 3; k ++ ) {

		const a = ( index ? index.getX( i + k ) : i + k ) * 3;
		const b = ( index ? index.getX( i + ( k + 1 ) % 3 ) : i + ( k + 1 ) % 3 ) * 3;
		if ( points[ a + 2 ] < from && points[ b + 2 ] < from ) continue;
		const ya = points[ a + 1 ], yb = points[ b + 1 ];
		for ( const cut of cuts ) {

			if ( ( ya < cut.y ) === ( yb < cut.y ) ) continue;
			const t = ( cut.y - ya ) / ( yb - ya );
			const z = points[ a + 2 ] + ( points[ b + 2 ] - points[ a + 2 ] ) * t;
			if ( z < from ) continue;
			const x = points[ a ] + ( points[ b ] - points[ a ] ) * t;
			const side = cut.sides[ x < 0 ? 0 : 1 ];
			if ( Math.abs( x ) + z > side.best ) Object.assign( side, { best: Math.abs( x ) + z, x, z } );

		}

	}

	// The first height whose corner is about as far out as any's (a flatbed's is its low deck's).
	const reach = cut => Math.min( cut.sides[ 0 ].best, cut.sides[ 1 ].best );
	const high = cuts.slice( 0, LEVELS.length );
	const most = Math.max( ...high.map( reach ) );
	const cut = ( most > - Infinity ? high : cuts ).find( cut => reach( cut ) > - Infinity && reach( cut ) > most - box.wide * 0.12 );
	if ( ! cut ) return [ - 1, 1 ].map( side => ( { x: side * box.wide * 0.43, y: Math.min( LEVELS[ 0 ] / scale, box.top * LOWER ), z: box.back } ) );
	return cut.sides.map( ( { x, z } ) => ( { x, y: cut.y, z } ) );

}

// The same in the body's own frame, so they go with it as it bobs. A model's looked over once, for every one of
// it about (other players' too): by its first shape, and how big it's drawn.
const seen = new WeakMap();
function cornersOf( pivot, scale, body ) {

	let shape = null;
	body.traverse( object => { if ( object.isMesh ) shape ??= object.geometry; } );
	if ( ! shape ) return null;
	const size = scale * body.scale.x, was = seen.get( shape );
	if ( was && Math.abs( was.size / size - 1 ) < 0.01 ) return was.corners;
	const corners = backCorners( pivot, scale, body )?.map( ( { x, y, z } ) => body.worldToLocal( pivot.localToWorld( new Vector3( x, y, z ) ) ) ) ?? null;
	seen.set( shape, { size, corners } );
	return corners;

}

export function createAirTrails( root, tint ) {

	const count = 2 * POINTS * ROW;
	const positions = new Float32Array( count * 3 );
	const ways = new Float32Array( count * 3 );
	const sides = new Float32Array( count );
	const colours = new Float32Array( count * 4 );
	const index = [];
	// Both lines' newest points come first, so the draw range takes in only those in use.
	for ( let i = 0; i < POINTS; i ++ ) for ( let line = 0; line < 2; line ++ ) for ( let k = 0; k < ROW; k ++ ) {

		const a = ( i * 2 + line ) * ROW + k, b = a + ROW * 2;
		if ( i < POINTS - 1 && k < ROW - 1 ) index.push( a, a + 1, b, a + 1, b + 1, b );

	}

	const geometry = new BufferGeometry();
	geometry.setIndex( index );
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ).setUsage( DynamicDrawUsage ) );
	geometry.setAttribute( 'way', new BufferAttribute( ways, 3 ).setUsage( DynamicDrawUsage ) );
	geometry.setAttribute( 'side', new BufferAttribute( sides, 1 ).setUsage( DynamicDrawUsage ) );
	geometry.setAttribute( 'color', new BufferAttribute( colours, 4 ).setUsage( DynamicDrawUsage ) );
	geometry.setDrawRange( 0, 0 );
	// (Drawn over what's behind it, not added to it: added, it's lost against a bright sky.)
	const material = new MeshBasicMaterial( { vertexColors: true, transparent: true, side: DoubleSide, forceSinglePass: true, depthWrite: false } );
	material.onBeforeCompile = shader => {

		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec3 way;\nattribute float side;' )
			.replace( '#include <project_vertex>', `
				vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
				vec3 across = cross( mat3( modelViewMatrix ) * way, mvPosition.xyz );
				float wide = length( across );
				if ( wide > 1e-5 ) mvPosition.xyz += across / wide * side * min( 1.0, - mvPosition.z / ${ THIN.toFixed( 1 ) } );
				vColor.a *= smoothstep( ${ NEAR[ 0 ].toFixed( 1 ) }, ${ NEAR[ 1 ].toFixed( 1 ) }, - mvPosition.z );
				gl_Position = projectionMatrix * mvPosition;` );

	};
	material.customProgramCacheKey = () => 'air-trails';
	const mesh = new Mesh( geometry, material );
	mesh.name = 'air-trails';
	mesh.frustumCulled = false;
	mesh.raycast = () => {};
	// Drawn once with nothing in it, as the ride's first seen, so its shader is ready before a jump.
	let readied = false;
	mesh.onAfterRender = ( renderer, scene, camera, shape, drawn ) => {

		// (Not a pass of its own that draws everything in another material.)
		if ( drawn === material ) readied = true;

	};
	root.add( mesh );

	// Each point: where both corners were, when, how strong, and the jump it belongs to.
	const points = Array.from( { length: POINTS }, () => ( { at: [ new Vector3(), new Vector3() ], born: - Infinity, life: LIFE, strength: 0, jump: null } ) );
	const nth = i => points[ ( head - i + POINTS ) % POINTS ];
	const glow = new Color();
	let head = 0;
	let clock = 0;
	let due = 0;
	// The jump or the supersonic run it's in: { tyre, time: s so far, shown: 0 to 1 }.
	let jump = null;
	// The back corners of each body the pivot's had to show (the ride's own, and the boat it turns into on
	// water), found once each.
	const known = new WeakMap();
	function bodyOf( pivot, size ) {

		for ( const body of pivot.children ) {

			if ( ! body.visible ) continue;
			if ( ! known.has( body ) ) known.set( body, cornersOf( pivot, size.scale, body ) );
			if ( known.get( body ) ) return body;

		}

		return null;

	}


	function write( row, line, at, half, alpha ) {

		for ( let k = 0; k < ROW; k ++ ) {

			const v = ( row * 2 + line ) * ROW + k;
			const [ across, strong, white ] = ACROSS[ k ];
			at.toArray( positions, v * 3 );
			_dir.toArray( ways, v * 3 );
			sides[ v ] = across * half;
			colours[ v * 4 ] = white ? 1 : glow.r;
			colours[ v * 4 + 1 ] = white ? 1 : glow.g;
			colours[ v * 4 + 2 ] = white ? 1 : glow.b;
			colours[ v * 4 + 3 ] = alpha * strong;

		}

	}

	return {

		mesh,

		// Each frame: the ride's pivot and size (as the fx's update has them), how fast it's going
		// (m/s), whether it's in the air, in a jump, and, supersonic on the ground, its rear tyres' points
		// in the pivot's frame (else null).
		update( pivot, size, speed, jumping, dt, tyres = null ) {

			clock += dt;
			const body = bodyOf( pivot, size );
			// (Not off the tyres of a car that's hidden while it's a boat.)
			const tyre = ! jumping && !! tyres?.length && body === pivot.children[ 0 ];
			if ( body && ( jumping || tyre ) ) {

				if ( jump?.tyre !== tyre ) {

					jump = { tyre, time: 0, shown: 0 };
					due = 0;

				}

				jump.time += dt;
				if ( tyre || jump.time >= SHOW_AFTER ) jump.shown = Math.min( 1, jump.shown + dt / EASE );
				due -= dt;
				const first = nth( 0 ).jump !== jump;
				if ( first || due <= 0 ) {

					due = STEP;
					head = ( head + 1 ) % POINTS;
					Object.assign( points[ head ], { born: clock, life: tyre ? Math.min( TYRE.life, TYRE.length / Math.max( speed, 1 ) ) : LIFE, jump } );

				}

				// The newest stays on the car till the next is laid, so the lines are joined to it.
				const point = points[ head ];
				point.strength = Math.min( 1, speed / SLOW );
				const [ left, right ] = point.at;
				if ( tyre ) {

					const a = tyres[ 0 ], b = tyres[ tyres.length - 1 ];
					const narrow = size.width < TYRE.bike;
					const middle = ( a.x + b.x ) / 2;
					const half = narrow ? TYRE.apart / size.scale : Math.abs( b.x - a.x ) / 2 + TYRE.out / size.scale;
					[ left, right ].forEach( ( at, line ) => pivot.localToWorld( at.set( middle + ( line ? half : - half ), TYRE.up / size.scale, a.z ) ) );

				} else {

					known.get( body ).forEach( ( corner, line ) => body.localToWorld( point.at[ line ].copy( corner ) ) );
					// (Its white core's edge on the car's own, not its middle: the glow alone is outside.)
					_dir.subVectors( right, left );
					const apart = _dir.length();
					_dir.multiplyScalar( Math.min( 0.5, HALF * 0.35 / Math.max( apart, 1e-6 ) ) );
					left.add( _dir );
					right.sub( _dir );

				}

			} else jump = null;

			let rows = 0, seen = false;
			for ( ; rows < POINTS; rows ++ ) {

				const point = nth( rows );
				if ( clock - point.born > LIFE ) break;
				if ( point.jump.shown > 0 && clock - point.born < point.life ) seen = true;

			}

			if ( ! seen || rows < 2 ) {

				geometry.setDrawRange( 0, 0 );
				mesh.visible = ! readied;
				return;

			}

			glow.copy( tint );
			const half = HALF * Math.max( 0.5, Math.min( 1.8, size.width / 1.8 ) );
			for ( let i = 0; i < rows; i ++ ) {

				const point = nth( i );
				const newer = i > 0 && nth( i - 1 ).jump === point.jump ? nth( i - 1 ) : null;
				const older = i < rows - 1 && nth( i + 1 ).jump === point.jump ? nth( i + 1 ) : null;
				// Nothing at either end of a jump's lines but the car's, so one jump's never join the next's.
				const end = ! older || ( ! newer && point.jump !== jump );
				const left = Math.max( 0, 1 - ( clock - point.born ) / point.life );
				const alpha = end ? 0 : 0.95 * left * point.strength * point.jump.shown;
				for ( let line = 0; line < 2; line ++ ) {

					_dir.subVectors( ( newer ?? point ).at[ line ], ( older ?? point ).at[ line ] );
					// (Thinning to a point as they fade.)
					write( i, line, point.at[ line ], half * ( point.jump.tyre ? TYRE.wide : 1 ) * ( 0.35 + 0.65 * left ), alpha );

				}

			}

			mesh.visible = true;
			geometry.setDrawRange( 0, ( rows - 1 ) * 2 * ( ROW - 1 ) * 6 );
			for ( const attribute of Object.values( geometry.attributes ) ) attribute.needsUpdate = true;

		},

		// The scene's frame moved: what's laid is carried by `matrix` (see the fx's transform).
		transform( matrix ) {

			for ( const point of points ) for ( const at of point.at ) at.applyMatrix4( matrix );

		},

	};

}
