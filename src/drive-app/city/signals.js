import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import { regionOf } from './pavement.js';
import { lightOf } from './roadnet.js';

// The traffic lights' lit lamps: props.js stands the signals (this says where: one across the
// junction from each way in, over its lanes, facing the traffic that stops for it; in Europe at the
// line it stops at), and here the one lamp that's on glows on each of its heads, by the same clock
// the traffic goes by (roadnet.js).

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const REACH = TOUCH ? 170 : 300;
// The model's heads (scripts/blender/city-props.py's signal, its front turned to -z): m along its
// arm, and the red, amber and green lamps' heights and front.
export const HEADS = [ 4, 6.6 ], TALL = { red: 5.65, amber: 5.31, green: 4.97 }, FRONT = - 0.21;
/** A shape the other way round, left to right (its faces still facing out). */
export function mirrored( from ) {

	const geometry = from.clone().scale( - 1, 1, 1 ), index = geometry.index.array;
	for ( let i = 0; i < index.length; i += 3 ) [ index[ i ], index[ i + 1 ] ] = [ index[ i + 1 ], index[ i ] ];
	return geometry;

}

// The traffic's clock as it was last heard: for whoever else goes by the lights (new-york-kerb.js).
export const NOW = { clock: 0 };
/** Whether a city's signals are low posts at the line where the traffic stops (Europe's), not arms over the road beyond the junction. */
export const kerbside = city => !! city?.origin && regionOf( city.origin ).laid === 1;
const GLOW = { red: 0xff2a14, amber: 0xffa000, green: 0x1dff7a };

// Whether a spot's on what was a strip between two streets, too narrow for a sidewalk and so laid as roadway (scrapsOf,
// pavement.js): a tree or a light there stood in the middle of the road.
const STRIP = 1.4;
export const strandedTest = ( roadsNear, onWalk ) => ( e, n ) => {

	if ( ! onWalk || onWalk( e, n ) || ! roadsNear( e, n, STRIP ) ) return false;
	for ( let k = 0; k < 4; k ++ ) {

		const x = Math.cos( k * Math.PI / 4 ) * STRIP, y = Math.sin( k * Math.PI / 4 ) * STRIP;
		if ( roadsNear( e + x, n + y, 0 ) && roadsNear( e - x, n - y, 0 ) ) return true;

	}

	return false;

};

/**
 * Where the signals stand: [ { e, n, heading (props.js's), approach, left (on the street's left, its arm the other way) } ].
 * @param roadsNear whether a road comes within a margin of a spot; built whether it's in a building
 * @param stranded whether it's on a strip that's laid as roadway (strandedTest)
 * @param twin how wide (m) a one-way street has to be to have another on its left, as New York's avenues do
 * @param low whether they're kerbside( city )
 */
export function signalSpots( net, { roadsNear, built = () => false, stranded = () => false, low = false, twin = low ? 8.5 : Infinity } ) {

	const spots = [];
	for ( const { e, n, ue, un, half, cross, back, approach } of net.posts ) {

		// Beyond the junction, on the side they drive on; or at the stop line, where there's no room there.
		for ( const side of approach.edge.oneway && half * 2 >= twin ? [ 1, - 1 ] : [ net.hand ?? 1 ] ) {

			let spot = null;
			for ( const [ on, out ] of [ ...low ? [ [ - back + 0.4, half + 0.62 ], [ - back - 0.8, half + 0.7 ], [ - back - 2, half + 0.8 ], [ - back - 3.6, half + 0.9 ] ] : [], [ cross + 1.6, half + 1.1 ], [ cross + 2.8, half + 1.1 ], [ cross + 1.6, half + 2.2 ], [ cross + 4, half + 2.4 ], [ - back + 0.6, half + 1.1 ], [ - back - 1, half + 1.3 ], [ - back - 3, half + 1.6 ] ] ) {

				const x = e + ue * on + un * out * side, y = n + un * on - ue * out * side;
				if ( on > 34 || roadsNear( x, y, 0.3 ) || built( x, y ) || stranded( x, y ) ) continue;
				spot = { e: x, n: y, heading: Math.atan2( ue, - un ), approach, ...side < 0 && { left: true } };
				break;

			}

			if ( spot && ! spots.some( o => Math.hypot( o.e - spot.e, o.n - spot.n ) < 1.5 && Math.cos( o.heading - spot.heading ) > 0.8 ) ) spots.push( spot );

		}

	}

	return spots;

}

// The signals mapped away from any junction with lights (a crossing's own, mid-street), in dm.
export function loneSignals( net ) {

	const out = [], lit = net.junctions.filter( junction => junction.control === 'signal' );
	const cells = new Map(), key = ( x, y ) => `${ Math.floor( x / 60 ) },${ Math.floor( y / 60 ) }`;
	for ( const junction of lit ) { const k = key( junction.e, junction.n ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( junction ); }
	for ( let i = 0; i + 1 < net.lone.length; i += 2 ) {

		const e = net.lone[ i ] / 10, n = net.lone[ i + 1 ] / 10;
		let near = false;
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) near ||= ( cells.get( key( e + dx * 60, n + dy * 60 ) ) ?? [] ).some( junction => Math.hypot( junction.e - e, junction.n - n ) < 45 );
		if ( ! near ) out.push( net.lone[ i ], net.lone[ i + 1 ] );

	}

	return out;

}

/**
 * @param signals props.js's: [ { matrix, mesh, i, approach (null: always green), heads and front (where its lamps are, if not the model's own),
 *   lamps (or each head by itself: [ x, front, { red, amber, green } heights, size ]) } ]
 */
export function buildSignals( signals ) {

	if ( ! signals.length ) return null;
	// A lamp: a bright disc, and a soft glow round it that shows from down the street.
	const position = [], shade = [], index = [];
	const ring = ( r0, r1, s0, s1, z ) => {

		const from = position.length / 3, count = 14;
		for ( let k = 0; k <= count; k ++ ) for ( const [ r, s ] of [ [ r0, s0 ], [ r1, s1 ] ] ) {

			position.push( Math.cos( k / count * 6.2832 ) * r, Math.sin( k / count * 6.2832 ) * r, z );
			shade.push( s, s, s );

		}

		for ( let k = 0; k < count; k ++ ) index.push( from + k * 2, from + k * 2 + 2, from + k * 2 + 1, from + k * 2 + 1, from + k * 2 + 2, from + k * 2 + 3 );

	};

	ring( 0, 0.13, 1.6, 1.3, 0 );
	ring( 0.13, 0.5, 0.45, 0, 0 );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( new Float32Array( shade ), 3 ) );
	geometry.setIndex( index );
	const mesh = new InstancedMesh( geometry, new MeshBasicMaterial( { vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending } ), TOUCH ? 160 : 420 );
	mesh.name = 'signal-lights';
	mesh.frustumCulled = false;
	mesh.count = 0;
	mesh.setColorAt( 0, new Color() );
	const m = new Matrix4(), local = new Matrix4(), scale = new Vector3(), colour = new Color();
	let left = 0;
	return {
		mesh, signals,
		// (Five times a second is plenty: `clock` the traffic's.)
		update( camera, dt, clock ) {

			NOW.clock = clock;
			if ( ( left -= dt ) > 0 ) return;
			left = 0.2;
			const most = mesh.instanceMatrix.count;
			let count = 0;
			for ( const { matrix, mesh: post, i, approach, heads = HEADS, front = FRONT, lamps = heads.map( x => [ x, front, TALL, 1 ] ) } of signals ) {

				const x = matrix.elements[ 12 ], z = matrix.elements[ 14 ];
				if ( Math.abs( x - camera.x ) > REACH || Math.abs( z - camera.z ) > REACH || count + 2 > most ) continue;
				// (Knocked down: dark. Its copy's hidden, scaled to nothing: impacts.js.)
				const now = post.instanceMatrix.array;
				if ( ! now[ i * 16 ] && ! now[ i * 16 + 2 ] ) continue;
				const light = approach ? lightOf( approach.junction, approach.group, clock ) : 'green';
				for ( const [ along, out, tall, size ] of lamps ) {

					m.multiplyMatrices( matrix, local.makeRotationY( Math.PI ).setPosition( along[ light ] ?? along, tall[ light ], out ).scale( scale.setScalar( size ) ) );
					mesh.setMatrixAt( count, m );
					mesh.setColorAt( count ++, colour.setHex( GLOW[ light ] ) );

				}

			}

			mesh.count = count;
			mesh.visible = count > 0;
			mesh.instanceMatrix.needsUpdate = true;
			mesh.instanceColor.needsUpdate = true;

		},
	};

}
