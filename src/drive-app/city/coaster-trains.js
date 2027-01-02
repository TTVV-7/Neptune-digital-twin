import { Color, DynamicDrawUsage, InstancedMesh, Matrix4, Vector3 } from 'three';
import { COASTER_STEP } from './coasters.js';
import { Shape, frontMaterial } from './front-kit.js';
import { runs } from './turning.js';

// The train on a roller coaster (coasters.js has its track): it waits while people get in, is drawn up the lift, and from the top
// runs as fast as the drop it's had makes it, slower over each hill, until the brakes before the station.
const G = 9.81, LIFT = 3.4, WAIT = 9, APART = 2.75, SEEN = 650;
const TRAINS = [ 0xc8352c, 0x2b62a8, 0xe3a62c, 0x2f8f5a ], SKIN = [ 0xe2b893, 0xc08a62, 0x8a5a3c, 0xf0cfb0 ], SHIRT = [ 0x3c7fb8, 0xe8e2d4, 0xc9463d, 0x4a8f5c, 0xe2b23c, 0x6a5aa0 ], HAIR = [ 0x3a2a1e, 0x1d1a18, 0x9a6c36 ];

/** How long a train takes to each of a track's points, from when it leaves: { times: [ s ], lap, order: [ the point each is ] }. */
export function paceOf( { points, lift: [ from ], way = 1 } ) {

	const n = points.length, order = Array.from( { length: n + 1 }, ( _, k ) => ( ( from + way * k ) % n + n ) % n ), times = [ 0 ];
	// (Where it's highest of all: the chain has it until there.)
	let peak = 1;
	for ( let k = 1; k < n * 0.5; k ++ ) if ( points[ order[ k ] ].h > points[ order[ peak ] ].h + 0.01 ) peak = k;
	const high = points[ order[ peak ] ].h, last = Math.max( peak + 1, n - 12 );
	for ( let k = 1; k <= n; k ++ ) {

		const a = points[ order[ k - 1 ] ], b = points[ order[ k ] ], far = Math.hypot( COASTER_STEP, b.h - a.h ), lost = 1 - 0.3 * Math.max( 0, k - peak ) / n;
		const free = Math.sqrt( 2 * G * Math.max( 0.9, ( high - ( a.h + b.h ) / 2 ) * lost ) ), v = k <= peak ? Math.min( LIFT, 1 + k * 0.5 ) : k > last ? Math.max( 2, free * ( 1 - ( k - last ) / ( n - last + 2 ) ) ) : Math.max( 4, free );
		times.push( times[ k - 1 ] + far / v );

	}
	return { times, lap: times[ n ], order };

}

function carOf( fine ) {

	const s = new Shape();
	s.block( - 0.72, 0.72, 0.2, 0.42, - 1.25, 1.25, 0xffffff, { sides: 'lrtbnf' } );
	for ( const x of [ - 1, 1 ] ) s.face( [ [ x * 0.74, 0.25, - 1.28 ], [ x * 0.74, 0.25, 1.2 ], [ x * 0.74, 0.92, 1.0 ], [ x * 0.74, 0.8, - 1.28 ] ], 0xffffff );
	s.face( [ [ - 0.74, 0.25, 1.22 ], [ 0.74, 0.25, 1.22 ], [ 0.7, 0.94, 0.98 ], [ - 0.7, 0.94, 0.98 ] ], 0xffffff );
	s.own = true;
	for ( const z of [ 0.1, - 1.15 ] ) s.block( - 0.68, 0.68, 0.42, 1.25, z - 0.1, z, 0x2c2a2c, { sides: 'lrtnf' } );
	for ( const z of fine ? [ - 0.85, 0.85 ] : [] ) for ( const x of [ - 0.64, 0.64 ] ) s.block( x - 0.06, x + 0.06, 0.02, 0.3, z - 0.15, z + 0.15, 0x46484a, { sides: 'lrnf' } );
	s.bar( [ - 0.6, 0.98, 0.72 ], [ 0.6, 0.98, 0.72 ], 0.05, 0.05, 0xc9ced2 ); s.bar( [ - 0.6, 0.98, - 0.5 ], [ 0.6, 0.98, - 0.5 ], 0.05, 0.05, 0xc9ced2 );
	// Two to a seat, most with their hands up.
	let k = 0;
	for ( const z of [ 0.3, - 0.95 ] ) for ( const x of [ - 0.34, 0.34 ] ) {

		const shirt = SHIRT[ k * 5 % SHIRT.length ], skin = SKIN[ k * 3 % SKIN.length ];
		s.block( x - 0.2, x + 0.2, 0.5, 1.1, z - 0.02, z + 0.22, shirt, { sides: 'lrtnf' } );
		s.turned( x, z + 0.1, [ [ 0.07, 1.1 ], [ 0.125, 1.2 ], [ 0.13, 1.32 ], [ 0.06, 1.42 ] ], skin, { sides: fine ? 7 : 4 } );
		if ( fine ) s.block( x - 0.12, x + 0.12, 1.3, 1.44, z - 0.04, z + 0.12, HAIR[ k % 3 ], { sides: 'lrtnf' } );
		if ( fine && k !== 2 ) for ( const e of [ - 1, 1 ] ) { s.bar( [ x + e * 0.2, 1.05, z + 0.1 ], [ x + e * 0.24, 1.4, z + 0.2 ], 0.08, 0.08, shirt ); s.bar( [ x + e * 0.24, 1.4, z + 0.2 ], [ x + e * 0.19, 1.72, z + 0.16 ], 0.06, 0.06, skin ); }
		k ++;

	}
	s.own = false;
	return s.geometry();

}
let car = null;

/** The train of one: a mesh that runs by itself (turning.js) while its square's there. `ground( x, y )` its height. Null on a track that isn't a loop. */
export function coasterTrain( plan, ground ) {

	const { points, closed } = plan, n = points.length;
	if ( ! closed || n < 40 || plan.tall < 4 ) return null;
	const { times, lap, order } = paceOf( plan ), count = plan.tall > 12 ? 6 : 4;
	const at = points.map( p => { const up = ground( p.x, p.y ) + p.h, c = Math.cos( p.lean ), s = Math.sin( p.lean ); return { spot: new Vector3( - p.x, up + 0.12, p.y ), up: new Vector3( - p.dy * s, c, - p.dx * s ) }; } );
	const mesh = new InstancedMesh( car ??= carOf( typeof navigator === 'undefined' || ! ( navigator.maxTouchPoints > 0 ) ), frontMaterial(), count ), paint = new Color( TRAINS[ Math.abs( Math.round( points[ 0 ].x + points[ 0 ].y * 3 ) ) % TRAINS.length ] );
	mesh.name = 'coaster-train';
	mesh.instanceMatrix.setUsage( DynamicDrawUsage );
	mesh.castShadow = true;
	mesh.frustumCulled = false;
	// (It goes by overhead: nothing's stopped by it.)
	mesh.raycast = () => {};
	for ( let i = 0; i < count; i ++ ) mesh.setColorAt( i, paint );
	const matrix = new Matrix4(), ahead = new Vector3(), side = new Vector3(), up = new Vector3(), spot = new Vector3(), next = new Vector3();
	const point = ( d, out, lift = null ) => { const t = ( d / COASTER_STEP % n + n ) % n, i = Math.floor( t ), a = at[ order[ i ] ], b = at[ order[ ( i + 1 ) % n ] ]; out.lerpVectors( a.spot, b.spot, t - i ); lift?.lerpVectors( a.up, b.up, t - i ); return out; };
	let time = Math.abs( points[ 0 ].x ) % lap, k = 0;
	const place = () => {

		const now = Math.max( 0, time - WAIT );
		if ( k > n - 1 || times[ k ] > now ) k = 0;
		while ( k < n - 1 && times[ k + 1 ] < now ) k ++;
		// (Its last car waits at the foot of the lift.)
		const d = ( k + Math.min( 1, ( now - times[ k ] ) / ( times[ k + 1 ] - times[ k ] ) ) ) * COASTER_STEP;
		for ( let i = 0; i < count; i ++ ) {

			const along = d - i * APART;
			point( along, spot, up ); point( along + 1.2, next ); ahead.copy( next ); point( along - 1.2, next ); ahead.sub( next ).normalize();
			side.crossVectors( up, ahead ).normalize(); up.crossVectors( ahead, side );
			mesh.setMatrixAt( i, matrix.makeBasis( side, up, ahead ).setPosition( spot ) );

		}
		mesh.instanceMatrix.needsUpdate = true;

	};
	place();
	runs( mesh, ( dt, camera ) => {

		time = ( time + dt ) % ( lap + WAIT );
		mesh.visible = ! camera || Math.hypot( camera.position.x - at[ 0 ].spot.x, camera.position.z - at[ 0 ].spot.z ) < SEEN;
		if ( mesh.visible ) place();

	} );
	return mesh;

}
