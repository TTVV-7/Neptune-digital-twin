import { BoxGeometry, BufferAttribute, Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, Quaternion, Raycaster, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blocks } from '../../walk.js';
import { insideRing } from './inside-plan.js';
import { isBuilding, openHole, shutHole } from './holes.js';

// Doors into the buildings, for somebody on foot: each building there's an inside to (insides.js) has one or two,
// at its shop's own door or in the middle of a wall by the street, drawn once you're out of the car and near.
// Walk up to one and it opens: a doorway through the wall (holes.js), what's behind it made just before.

// How near (m) a building's doors are drawn from, its inside made ready, and a door opened and shut again.
const SEEN = { small: 32, large: 48 }, READY = 13, OPENS = 2.7, SHUTS = 4;
// The most drawn, and to a building.
const MOST = 40, EACH = 2;
// The doorway (m), how thick its frame is, and how far that stands out of the wall and in through it.
const WIDE = 1.5, HIGH = 2.25, FRAME = 0.11, OUT = 0.1, IN = 0.3;
const PAINTS = [ 0x2f4a3c, 0x6b2f2a, 0x27405e, 0x3a3d42, 0x7a5a36, 0x1f5f66 ];

const box = ( x, y, z, w, h, d, hex ) => {

	const geometry = new BoxGeometry( w, h, d ).translate( x, y, z ), hue = new Color( hex ), colour = new Float32Array( geometry.attributes.position.count * 3 );
	for ( let i = 0; i < colour.length; i += 3 ) hue.toArray( colour, i );
	return geometry.setAttribute( 'color', new BufferAttribute( colour, 3 ) );

};

/** Where a building's walls might have a door: { e, n (on the wall), oe, on (out of it), long }, those it'd rather have first.
 * f: a footprint; shops: the shopfronts of its square (shops.js); road( e, n, within ) => a street there. In the footprint's own metres. */
export function doorSpots( f, shops = [], road = () => false ) {

	const { p } = f, spots = [];
	let area = 0;
	for ( let i = 0; i < p.length; i ++ ) { const a = p[ i ], b = p[ ( i + 1 ) % p.length ]; area += a.x * b.y - b.x * a.y; }
	for ( const { at: [ x, y ], out: [ oe, on ], right: [ re, rn ], width, door, shut } of shops ) {

		if ( shut || door === undefined || Math.abs( x - p[ 0 ].x ) > 200 || Math.abs( y - p[ 0 ].y ) > 200 ) continue;
		const e = x + re * ( door - width / 2 ), n = y + rn * ( door - width / 2 );
		if ( insideRing( p, e - oe * 0.6, n - on * 0.6 ) ) spots.push( { e, n, oe, on, long: width, shop: true, worth: 100 + width } );

	}

	for ( let i = 0; i < p.length; i ++ ) {

		const a = p[ i ], b = p[ ( i + 1 ) % p.length ], long = Math.hypot( b.x - a.x, b.y - a.y ), s = Math.sign( area ) || 1;
		if ( long < 3.2 ) continue;
		const oe = ( b.y - a.y ) / long * s, on = - ( b.x - a.x ) / long * s, e = ( a.x + b.x ) / 2, n = ( a.y + b.y ) / 2;
		spots.push( { e, n, oe, on, long, shop: false, worth: Math.min( long, 30 ) + ( road( e + oe * 5, n + on * 5, 4 ) ? 40 : road( e + oe * 9, n + on * 9, 6 ) ? 20 : 0 ) } );

	}

	return spots.sort( ( a, b ) => b.worth - a.worth );

}

/**
 * @param scene, small (a phone)
 * @param insides insides.js's
 * @param colliders () => what's walked into
 * @param groundAt ( east, north, from ) => the ground's height, looked for down from there, or null
 * @param square ( east, north ) => { list (footprints), dx, dy, shops } of the square a spot's in, or null
 * @param blocked ( east, north ) => in a building; road ( east, north, within ) => on a street, or so near one
 * @param toast ( text ) => void
 */
export function createDoors( { scene, small = false, insides, colliders, groundAt, square, blocked, road, toast = () => {} } ) {

	const group = new Group();
	group.name = 'doors';
	scene.add( group );
	const known = new WeakMap();
	let shown = [], open = new Set(), queue = null, looked = 1, told = false, meshes = null;

	function make() {

		const deep = OUT + IN, middle = ( OUT - IN ) / 2, tall = HIGH + FRAME;
		const frame = mergeGeometries( [
			box( - ( WIDE + FRAME ) / 2, tall / 2 - 0.1, middle, FRAME, tall + 0.2, deep, 0xf1eee6 ), box( ( WIDE + FRAME ) / 2, tall / 2 - 0.1, middle, FRAME, tall + 0.2, deep, 0xf1eee6 ),
			box( 0, HIGH + FRAME / 2, middle, WIDE + FRAME * 2, FRAME, deep, 0xf1eee6 ), box( 0, - 0.16, middle, WIDE, 0.34, deep + 0.1, 0x8b8880 ),
		] );
		// One leaf, hung at x = 0: a frame of its own round a pane, white where the paint goes.
		const w = WIDE / 2 - 0.01, leaf = mergeGeometries( [
			box( 0.05, HIGH / 2, 0, 0.1, HIGH, 0.05, 0xffffff ), box( w - 0.05, HIGH / 2, 0, 0.1, HIGH, 0.05, 0xffffff ),
			box( w / 2, 0.35, 0, w - 0.2, 0.7, 0.05, 0xffffff ), box( w / 2, HIGH - 0.07, 0, w - 0.2, 0.14, 0.05, 0xffffff ),
			box( w / 2, 1.4, 0, w - 0.2, 1.42, 0.02, 0x9fc3cf ),
			box( w - 0.07, 1.1, 0, 0.035, 0.34, 0.13, 0xd9b25a ),
		] );
		// A lamp over it, lit day and night: how a door's told from the pictures of them on the walls.
		const lamp = new BoxGeometry( WIDE * 0.7, 0.07, 0.16 ).translate( 0, HIGH + FRAME + 0.07, OUT );
		const paint = new MeshLambertMaterial( { vertexColors: true } );
		const mesh = ( geometry, material, many, name ) => { const made = new InstancedMesh( geometry, material, many ); made.name = name; made.count = 0; made.frustumCulled = false; group.add( made ); return made; };
		meshes = { frame: mesh( frame, paint, MOST, 'door-frames' ), leaf: mesh( leaf, paint, MOST * 2, 'door-leaves' ), lamp: mesh( lamp, new MeshBasicMaterial( { color: 0xffe2a8 } ), MOST, 'door-lamps' ) };

	}

	const ray = new Raycaster(), from = new Vector3(), way = new Vector3();
	// Whether a spot will do: the building's own wall right there, level ground before it, and nothing in the way.
	function tried( { e, n, oe, on, long, shop }, { dx, dy } ) {

		const x = e + dx, y = n + dy;
		if ( blocked( x + oe * 1.3, y + on * 1.3 ) ) return null;
		const near = insides.heightAt( x, y ), ground = groundAt( x + oe * 1.1, y + on * 1.1, near + 2.5 );
		if ( ground === null || Math.abs( ground - near ) > 0.7 ) return null;
		ray.set( from.set( - x - oe * 1.8, ground + 1.2, y + on * 1.8 ), way.set( oe, 0, - on ) );
		ray.far = 3;
		const hit = ray.intersectObjects( colliders(), true ).find( blocks );
		if ( ! hit || ! isBuilding( hit.object.name ) || Math.abs( hit.distance - 1.8 ) > 0.9 ) return null;
		const { point } = hit;
		return { e: - point.x + ( shop ? oe * 0.09 : 0 ), n: point.z + ( shop ? on * 0.09 : 0 ), wide: shop ? 0.8 : 1, trim: shop ? 0x3a3b3d : 0xffffff, y: Math.max( ground, near ), oe, on, long, swing: 0, hole: null };

	}

	// The doors of the buildings round here, one spot tried a call.
	function* find( e, n ) {

		const here = square( e, n ), found = [];
		if ( ! here ) return found;
		const far = SEEN[ small ? 'small' : 'large' ], x = e - here.dx, y = n - here.dy, near = [];
		for ( const f of here.list ) {

			const [ x0, y0, x1, y1 ] = f.box ?? [ f.p[ 0 ].x, f.p[ 0 ].y, f.p[ 0 ].x, f.p[ 0 ].y ];
			const off = Math.hypot( Math.max( x0 - x, 0, x - x1 ), Math.max( y0 - y, 0, y - y1 ) );
			if ( off < far && insides.hasDoor( f, here ) ) near.push( [ off, f ] );

		}

		yield;
		for ( const [ , f ] of near.sort( ( a, b ) => a[ 0 ] - b[ 0 ] ) ) {

			if ( ! known.has( f ) ) {

				const doors = [], place = insides.placeOf( f, here );
				if ( place.ceiling - place.floor > HIGH + 0.2 ) for ( const spot of doorSpots( f, here.shops, ( a, b, within ) => road( a + here.dx, b + here.dy, within ) ).slice( 0, 6 ) ) {

					if ( doors.some( one => Math.hypot( one.e - spot.e - here.dx, one.n - spot.n - here.dy ) < 6 ) ) continue;
					const door = tried( spot, here );
					yield;
					if ( ! door ) continue;
					doors.push( Object.assign( door, { place, paint: PAINTS[ Math.abs( f.index + doors.length ) % PAINTS.length ] } ) );
					if ( doors.length >= EACH ) break;

				}

				known.set( f, doors );
				// (What's put inside keeps clear of them.)
				place.doors = doors;

			}

			// (Two outlines over one another share a wall: one door there.)
			for ( const door of known.get( f ) ) if ( ! found.some( other => Math.hypot( other.e - door.e, other.n - door.n ) < 3 ) ) found.push( door );
			if ( found.length >= MOST ) break;

		}

		return found.slice( 0, MOST );

	}

	const m = new Matrix4(), q = new Quaternion(), turn = new Quaternion(), at = new Vector3(), size = new Vector3(), up = new Vector3( 0, 1, 0 ), side = new Vector3(), hue = new Color();
	function draw() {

		if ( ! meshes ) make();
		const { frame, leaf, lamp } = meshes;
		for ( const [ i, door ] of shown.entries() ) {

			// (Local x is along the wall, z out of it.)
			q.setFromAxisAngle( up, Math.atan2( - door.oe, door.on ) );
			// (A shop's is as wide as the door its front has, before its glass, and dark as most of them are.)
			size.set( door.wide, 1, 1 );
			m.compose( at.set( - door.e, door.y, door.n ), q, size );
			frame.setMatrixAt( i, m );
			frame.setColorAt( i, hue.setHex( door.trim ) );
			lamp.setMatrixAt( i, m );
			for ( const s of [ - 1, 1 ] ) {

				side.set( s * - WIDE / 2 * door.wide, 0, 0 ).applyQuaternion( q ).add( at );
				// (Swung in, out of the way.)
				turn.setFromAxisAngle( up, ( s > 0 ? 0 : Math.PI ) + s * door.swing * 1.65 ).premultiply( q );
				const k = i * 2 + ( s > 0 ? 1 : 0 );
				leaf.setMatrixAt( k, m.compose( side, turn, size ) );
				leaf.setColorAt( k, hue.setHex( door.paint ) );

			}

		}

		frame.count = lamp.count = shown.length;
		leaf.count = shown.length * 2;
		for ( const mesh of [ frame, leaf, lamp ] ) mesh.instanceMatrix.needsUpdate = true;
		for ( const mesh of [ frame, leaf ] ) if ( mesh.instanceColor ) mesh.instanceColor.needsUpdate = true;

	}

	function shut( door ) {

		if ( door.hole ) shutHole( door.hole );
		door.hole = null;
		door.swing = 0;
		open.delete( door );

	}

	return {
		group,
		get shown() { return shown; },
		// Each frame. walker: { east, north, y } of whoever's on foot, or null.
		update( dt, walker ) {

			if ( ! walker ) {

				if ( ! shown.length && ! queue ) return;
				for ( const door of [ ...open ] ) shut( door );
				shown = [];
				queue = null;
				looked = 1;
				if ( meshes ) draw();
				return;

			}

			const { east, north, y } = walker;
			looked += dt;
			if ( ! queue && looked > 0.5 ) { looked = 0; queue = find( east, north ); }
			let redraw = false;
			if ( queue ) {

				const step = queue.next();
				if ( step.done ) {

					queue = null;
					const now = new Set( step.value );
					// (One that's open stays till it's shut.)
					for ( const door of open ) now.add( door );
					if ( now.size !== shown.length || shown.some( door => ! now.has( door ) ) ) { shown = [ ...now ].slice( 0, MOST ); redraw = true; }
					if ( shown.length && ! told ) { told = true; toast( 'Buildings have doors now: walk up to one with a lamp over it' ); }

				}

			}

			let next = null, nearest = READY;
			for ( const door of shown ) {

				const off = Math.hypot( door.e - east, door.n - north ), level = Math.abs( y - door.y ) < 2.2;
				if ( level && off < nearest ) { nearest = off; next = door; }
				if ( ! door.hole && level && off < OPENS && insides.made.has( door.place ) ) {

					door.hole = openHole( { at: { x: - door.e, z: door.n }, ux: - door.oe, uz: door.on, long: 0.75, half: WIDE / 2 * door.wide, top: door.y + HIGH, low: door.y - 0.6, neat: true } );
					open.add( door );

				}

				const wanted = door.hole && off < SHUTS ? 1 : 0;
				if ( door.swing !== wanted ) { door.swing = wanted ? Math.min( 1, door.swing + dt * 3.5 ) : Math.max( 0, door.swing - dt * 3.5 ); redraw = true; }
				if ( door.hole && ! wanted && door.swing === 0 ) shut( door );

			}

			if ( next ) insides.begin( next.place );
			if ( redraw ) draw();

		},
		clear() { for ( const door of [ ...open ] ) shut( door ); shown = []; queue = null; if ( meshes ) draw(); },
	};

}
