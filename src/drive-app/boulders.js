import { BoxGeometry, Color, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { WORLDS } from './worlds.js';

// Boulders on the far worlds (docs/world-drive.md, "Driving on the far worlds"): real on every one
// of them (thrown out round young craters on the Moon, Mars's boulder fields, blocks round Vesta's
// and Ceres's craters), but metres across, too small for the worlds' height maps, so made up here,
// the same every time and for everyone: each world is cut into cells BOULDERS.cell m square (rows
// of latitude, each cut along its own longitude), and each cell's boulders drawn from a hash of the
// world and the cell, thicker where the ground is steep (crater walls and rims, `freshness`). Only
// the cells within `near` m of the car are built, and those past `far` let go: instanced rocks, each
// with an invisible box the car hits (colliders, which main.js adds to what the Driver raycasts, as
// world-hardware.js's are), so on the loose ground it skates off one spinning (drive.js's spinOut).
// None within `clear` m of a start spot, hardware or a boost pad (main.js's `blocked`).

// cell: m; near, far: m from the car; size: m across, least and most; clear: m kept free round a
// blocked spot; most: boulders a cell can have at most; plain: the share of those that are there on
// flat ground, times up to `rimBoost` on the steepest.
export const BOULDERS = { cell: 200, near: 600, far: 900, size: [ 0.5, 3 ], clear: 30, most: 12, plain: 0.12, rimBoost: 4 };
// How often (s) the cells round the car are looked at again.
const LOOK = 0.5;
// A boulder's height over its width, and how much of its height is sunk in the ground.
const SQUAT = 0.65;
const SINK = 0.3;
const RAD = Math.PI / 180;

function mix( h ) {

	h = Math.imul( h ^ ( h >>> 16 ), 0x7feb352d );
	h = Math.imul( h ^ ( h >>> 15 ), 0x846ca68b );
	return ( h ^ ( h >>> 16 ) ) >>> 0;

}

const unit = h => h / 0x100000000;
const salt = id => [ ...String( id ) ].reduce( ( h, c ) => mix( h ^ c.charCodeAt( 0 ) ), 0x9e3779b9 );

// The size (degrees) of cell row i's latitude and of its longitude on `world`.
function cellSize( world, i ) {

	const radius = WORLDS[ world ].radius;
	const lat = BOULDERS.cell / radius / RAD;
	const middle = Math.min( 89, Math.abs( ( i + 0.5 ) * lat ) );
	return { lat, lon: BOULDERS.cell / ( radius * Math.cos( middle * RAD ) ) / RAD };

}

// The boulders in cell ( i, j ) of `world`: [ { lat, lon, size (m across), yaw (degrees), keep (0..1:
// thinned in order of it, on a phone) } ], the same every time. `freshness( lat, lon )`: 0 on flat
// ground to 1 on the steepest, where there are up to BOULDERS.rimBoost times as many.
export function bouldersIn( world, i, j, { freshness } ) {

	const { lat: dLat, lon: dLon } = cellSize( world, i );
	const out = [];
	let h = mix( salt( world ) ^ mix( Math.imul( i, 0x27d4eb2d ) ^ mix( j ) ) );
	for ( let k = 0; k < BOULDERS.most; k ++ ) {

		const lat = ( i + unit( h = mix( h ) ) ) * dLat;
		const lon = ( j + unit( h = mix( h ) ) ) * dLon;
		const chance = unit( h = mix( h ) );
		const r = unit( h = mix( h ) );
		const yaw = unit( h = mix( h ) ) * 360;
		const keep = unit( h = mix( h ) );
		// (The ground's steepness only asked where a boulder could be: it's the slow part.)
		if ( chance >= BOULDERS.plain * BOULDERS.rimBoost ) continue;
		const f = Math.max( 0, Math.min( 1, freshness( lat, lon ) ) );
		if ( chance >= BOULDERS.plain * ( 1 + ( BOULDERS.rimBoost - 1 ) * f ) ) continue;
		out.push( { lat, lon, size: BOULDERS.size[ 0 ] + ( BOULDERS.size[ 1 ] - BOULDERS.size[ 0 ] ) * r ** 3, yaw, keep } );

	}

	return out;

}

// Whether a boulder stays: not where `blocked( lat, lon )` says (a start spot, hardware, a pad).
export function keepBoulder( boulder, blocked ) {

	return ! blocked( boulder.lat, boulder.lon );

}

// A lumpy rock, about 1 across and SQUAT high, its faces flat (it's chipped stone).
function rockGeometry() {

	const geometry = new IcosahedronGeometry( 0.5, 1 );
	const p = geometry.attributes.position;
	const v = new Vector3();
	for ( let n = 0; n < p.count; n ++ ) {

		v.fromBufferAttribute( p, n );
		// Pushed in or out by where the point is, so the faces meeting there stay joined.
		const h = mix( Math.round( v.x * 1000 ) * 73856093 ^ Math.round( v.y * 1000 ) * 19349663 ^ Math.round( v.z * 1000 ) * 83492791 );
		v.multiplyScalar( 0.8 + 0.4 * unit( h ) );
		p.setXYZ( n, v.x, v.y * SQUAT, v.z );

	}

	geometry.computeVertexNormals();
	return geometry;

}

// bodyOf( id ): a world's body ({ group, ellipsoid, heightAt }); blocked( lat, lon ): kept clear;
// freshness( lat, lon ): 0 flat to 1 steepest; detail(): the share of them built (1, fewer on a
// phone); colourOf( id ): the rock's colour there.
export function createBoulders( { bodyOf, blocked, freshness, detail = () => 1, colourOf = () => 0x8a857c } ) {

	let world = null;
	let group = null;
	let since = LOOK;
	const geometry = rockGeometry();
	const material = new MeshStandardMaterial( { color: 0xffffff, roughness: 0.95, metalness: 0, flatShading: true } );
	const hidden = new MeshBasicMaterial( { visible: false } );
	// Each built cell's { mesh, boxes } by "i,j".
	const built = new Map();
	const colliders = new Group();
	colliders.name = 'boulder-colliders';
	const _p = new Vector3(), _up = new Vector3(), _north = new Vector3(), _east = new Vector3(), _south = new Vector3();
	const _basis = new Matrix4(), _q = new Quaternion(), _turn = new Quaternion(), _m = new Matrix4(), _s = new Vector3();
	const _colour = new Color();
	const Y = new Vector3( 0, 1, 0 );

	function setWorld( id ) {

		if ( id === world ) return;
		clear();
		world = id;
		const body = id ? bodyOf( id ) : null;
		if ( ! body || ! WORLDS[ id ]?.surface ) {

			world = null;
			return;

		}

		group = new Group();
		group.name = 'boulders';
		body.group.add( group, colliders );
		material.color.set( colourOf( id ) );
		since = LOOK;

	}

	function clear() {

		for ( const key of [ ...built.keys() ] ) drop( key );
		group?.removeFromParent();
		colliders.removeFromParent();
		group = null;

	}

	// Every frame: `car` { lat, lon } while driving on the world, else null.
	function update( dt, car ) {

		if ( ! group || ! car ) return;
		since += dt;
		if ( since < LOOK ) return;
		since = 0;
		const body = bodyOf( world );
		if ( body?.heightAt( car.lat, car.lon ) == null ) return;
		const radius = WORLDS[ world ].radius;
		const rows = Math.ceil( BOULDERS.near / BOULDERS.cell );
		const ci = Math.floor( car.lat / cellSize( world, 0 ).lat );
		const wanted = new Set();
		for ( let i = ci - rows; i <= ci + rows; i ++ ) {

			const size = cellSize( world, i );
			const across = Math.ceil( BOULDERS.near / BOULDERS.cell / ( size.lon / size.lat ) ) + 1;
			const cj = Math.floor( car.lon / size.lon );
			for ( let j = cj - across; j <= cj + across; j ++ ) {

				if ( away( car, i, j, size, radius ) <= BOULDERS.near ) wanted.add( `${ i },${ j }` );

			}

		}

		for ( const key of wanted ) if ( ! built.has( key ) ) build( key, body );
		for ( const key of [ ...built.keys() ] ) {

			const [ i, j ] = key.split( ',' ).map( Number );
			if ( ! wanted.has( key ) && away( car, i, j, cellSize( world, i ), radius ) > BOULDERS.far ) drop( key );

		}

	}

	// How far (m) the car is from the middle of cell ( i, j ).
	function away( car, i, j, size, radius ) {

		const lat = ( i + 0.5 ) * size.lat, lon = ( j + 0.5 ) * size.lon;
		return Math.hypot( ( lat - car.lat ) * RAD * radius, ( lon - car.lon ) * RAD * radius * Math.cos( car.lat * RAD ) );

	}

	function build( key, body ) {

		const [ i, j ] = key.split( ',' ).map( Number );
		const share = detail();
		const rocks = bouldersIn( world, i, j, { freshness } ).filter( b => b.keep < share && keepBoulder( b, blocked ) );
		const boxes = [];
		let mesh = null;
		if ( rocks.length ) {

			mesh = new InstancedMesh( geometry, material, rocks.length );
			mesh.instanceMatrix.setUsage( DynamicDrawUsage );
			mesh.name = `boulders-${ key }`;
			rocks.forEach( ( rock, n ) => {

				place( body, rock, _m );
				mesh.setMatrixAt( n, _m );
				// A little lighter or darker each.
				mesh.setColorAt( n, _colour.setScalar( 0.8 + 0.4 * rock.keep ) );
				const box = new Mesh( new BoxGeometry( rock.size * 0.85, rock.size * SQUAT * ( 1 - SINK ), rock.size * 0.85 ), hidden );
				box.position.copy( _p );
				box.quaternion.copy( _q );
				box.name = `boulder-${ key }-${ n }`;
				box.updateMatrix();
				box.updateMatrixWorld( true );
				colliders.add( box );
				boxes.push( box );

			} );
			mesh.instanceMatrix.needsUpdate = true;
			mesh.computeBoundingSphere();
			group.add( mesh );

		}

		built.set( key, { mesh, boxes } );

	}

	// `rock`'s matrix on `body`'s ground into `out`; leaves _p at the middle of what shows of it over
	// the ground and _q its turn (upright to the ground, turned by its yaw), for its box.
	function place( body, rock, out ) {

		const { lat, lon, size, yaw } = rock;
		const ground = body.heightAt( lat, lon ) ?? 0;
		const sunk = ground + size * SQUAT * ( 0.5 - SINK );
		body.ellipsoid.getCartographicToPosition( lat * RAD, lon * RAD, sunk, _p );
		body.ellipsoid.getCartographicToPosition( lat * RAD, lon * RAD, sunk + 1, _up ).sub( _p ).normalize();
		body.ellipsoid.getCartographicToPosition( ( lat + 0.001 ) * RAD, lon * RAD, sunk, _north ).sub( _p );
		_north.addScaledVector( _up, - _north.dot( _up ) ).normalize();
		_east.crossVectors( _north, _up ).normalize();
		_south.copy( _north ).negate();
		_basis.makeBasis( _east, _up, _south );
		_q.setFromRotationMatrix( _basis ).multiply( _turn.setFromAxisAngle( Y, - yaw * RAD ) );
		out.compose( _p, _q, _s.setScalar( size ) );
		// (The box's middle: what shows over the ground.)
		_p.addScaledVector( _up, size * SQUAT * SINK / 2 );

	}

	function drop( key ) {

		const cell = built.get( key );
		if ( ! cell ) return;
		if ( cell.mesh ) {

			cell.mesh.removeFromParent();
			cell.mesh.dispose();

		}

		for ( const box of cell.boxes ) {

			box.removeFromParent();
			box.geometry.dispose();

		}

		built.delete( key );

	}

	// Let go of every cell built, to be built again (checked against `blocked` afresh) at the next
	// look: put down somewhere new on the same world, a rock already built there mustn't stay.
	function refresh() {

		for ( const key of [ ...built.keys() ] ) drop( key );
		since = LOOK;

	}

	return {
		setWorld,
		update,
		refresh,
		// What the car hits (empty off the far worlds).
		colliders,
		// How many are built now (the tests).
		get count() {

			let n = 0;
			for ( const cell of built.values() ) n += cell.boxes.length;
			return n;

		},
	};

}
