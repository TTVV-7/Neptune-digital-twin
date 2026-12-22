import { BufferAttribute, BufferGeometry, Group, Mesh, Sphere, Vector3, Box3 } from 'three';

// Drawing only what's near: the city's big meshes (the ground, every street, sidewalk, building,
// roof and shopfront, each one mesh for the whole city as build.js makes them) cut into squares of
// SIZE m, so the renderer skips the squares out of view (three.js leaves out a mesh whose bounds are
// off screen) and update() hides the ones past a range (nearer on a phone or tablet). Hidden squares
// are still there for rays, so nothing you drive into goes missing.
//
// Each square has its own points, and only the squares near you are kept on the graphics card: one
// left well behind is let go there (and sent again if you come back). Until Dec 2026 the squares
// shared the whole city's points, so one square in view kept all of Vancouver's streets and walls,
// 760 MB of them, on the card, which an iPhone's Safari doesn't survive. The points are packed as they're
// split: a corner two triangles share is kept once, and directions take 4 bytes rather than 12.

const SIZE = 400;
// Meshes smaller than this many points stay whole.
const BIG = 20000;
// How far (m) past the drawing range a square is let go by the graphics card.
const LET_GO = 250;

// skip: names of meshes to leave whole. shared: names of meshes whose points something still
// changes by their place in the whole (shops.js's signs): their squares share them, as they are.
export function tileCity( root, { skip = new Set(), shared = new Set( [ 'shop signs' ] ) } = {} ) {

	const found = [];
	root.traverse( o => {

		if ( ! o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || skip.has( o.name ) || o.userData.square ) return;
		if ( ! o.geometry?.attributes.position || o.geometry.attributes.position.count < BIG ) return;
		if ( o.geometry.groups.length > 1 || Array.isArray( o.material ) ) return;
		found.push( o );

	} );

	const tiles = [];
	for ( const mesh of found ) {

		const own = ! shared.has( mesh.name );
		const group = cut( mesh, own );
		mesh.parent.add( group );
		mesh.removeFromParent();
		// (Whole, it's only been in the page: nothing of it is on the graphics card.)
		if ( own ) mesh.geometry.dispose();
		// The squares never move: their matrices are worked out once, not walked every frame.
		group.parent.updateWorldMatrix( true, false );
		group.updateMatrixWorld( true );
		group.updateMatrixWorld = () => {};
		group.children.forEach( tile => tiles.push( tile ) );

	}

	// (`update` below keeps this function's names alive: without this, every mesh as it was whole.)
	found.length = 0;

	let last = - Infinity;
	return {
		tiles,
		// Hide the squares further than `range` m from `at` (a camera's position), a few times a second.
		update( at, range, now = performance.now() ) {

			if ( now - last < 250 ) return;
			last = now;
			for ( const tile of tiles ) {

				const s = tile.geometry.boundingSphere, away = s.center.distanceTo( at ) - s.radius;
				tile.visible = away < range;
				if ( tile.visible ) tile.userData.held = true;
				else if ( tile.userData.held && tile.userData.own && away > range + LET_GO ) {

					// (Its points stay in the page, for rays and for the next time it's drawn.)
					tile.geometry.dispose();
					tile.userData.held = false;

				}

			}

		},
	};

}

function cut( mesh, own ) {

	const { geometry } = mesh;
	const position = geometry.attributes.position;
	const index = geometry.index;
	const triangles = index ? index.count / 3 : position.count / 3;
	const corner = index ? ( t, k ) => index.getX( t * 3 + k ) : ( t, k ) => t * 3 + k;
	mesh.updateMatrix();
	// Which square each triangle is in, then the triangles square by square.
	const squares = new Map(), square = new Uint16Array( triangles ), counts = [];
	for ( let t = 0; t < triangles; t ++ ) {

		let x = 0, z = 0;
		for ( let k = 0; k < 3; k ++ ) {

			const i = corner( t, k );
			x += position.getX( i );
			z += position.getZ( i );

		}

		const key = ( Math.floor( x / 3 / SIZE ) + 32768 ) * 65536 + Math.floor( z / 3 / SIZE ) + 32768;
		let n = squares.get( key );
		if ( n === undefined ) {

			squares.set( key, n = counts.length );
			counts.push( 0 );

		}

		square[ t ] = n;
		counts[ n ] ++;

	}

	const lists = counts.map( n => new Uint32Array( n * 3 ) ), filled = counts.map( () => 0 );
	for ( let t = 0; t < triangles; t ++ ) {

		const n = square[ t ], list = lists[ n ];
		for ( let k = 0; k < 3; k ++ ) list[ filled[ n ] ++ ] = corner( t, k );

	}

	const group = new Group();
	group.name = mesh.name;
	group.position.copy( mesh.position );
	group.quaternion.copy( mesh.quaternion );
	group.scale.copy( mesh.scale );
	const box = new Box3(), p = new Vector3();
	for ( const [ n, list ] of lists.entries() ) {

		box.makeEmpty();
		for ( const i of list ) box.expandByPoint( p.fromBufferAttribute( position, i ) );
		const part = own ? pack( geometry.attributes, list ) : share( geometry.attributes, list );
		lists[ n ] = null;
		part.boundingBox = box.clone();
		part.boundingSphere = box.getBoundingSphere( new Sphere() );
		const tile = new Mesh( part, mesh.material );
		tile.name = mesh.name;
		tile.castShadow = mesh.castShadow;
		tile.receiveShadow = mesh.receiveShadow;
		tile.renderOrder = mesh.renderOrder;
		tile.frustumCulled = true;
		tile.userData.square = true;
		tile.userData.own = own;
		group.add( tile );

	}

	return group;

}

function share( attributes, list ) {

	const part = new BufferGeometry();
	for ( const [ name, attribute ] of Object.entries( attributes ) ) part.setAttribute( name, attribute );
	part.setIndex( new BufferAttribute( list, 1 ) );
	return part;

}

// The points `list` names, on their own: build.js makes every triangle its own three, so the two of
// a quad repeat two corners, one right after the other. A corner is looked for among the last few
// kept, and kept once if every one of its numbers is the same.
const RECENT = 6;
// What a wall's points say about it (build.js's Walls) in whole numbers: its colour in 255ths, and its
// facade's three in 16 bits (the last can be below 0: walls.js turns it back). 12 bytes less a point,
// and a dense square has millions. Only where every number fits.
const SMALL = {
	tint: { Type: Uint8Array, times: 255, normalized: true, fits: v => v >= 0 && v <= 1 },
	facade: { Type: Uint16Array, times: 1, normalized: false, fits: v => Number.isInteger( v ) && v > - 1000 && v < 64536 },
};
export function pack( attributes, list ) {

	const names = Object.keys( attributes ).map( name => ( { name, from: attributes[ name ], size: attributes[ name ].itemSize } ) );
	const plain = names.every( ( { from } ) => ! from.isInterleavedBufferAttribute );
	const kept = new Uint32Array( list.length ), index = new Uint32Array( list.length );
	let count = 0;
	const same = ( a, b ) => {

		if ( a === b ) return true;
		if ( ! plain ) return false;
		for ( const { from, size } of names ) for ( let k = 0; k < size; k ++ ) if ( from.array[ a * size + k ] !== from.array[ b * size + k ] ) return false;
		return true;

	};
	for ( let i = 0; i < list.length; i ++ ) {

		let at = - 1;
		for ( let back = count - 1; back >= 0 && back >= count - RECENT; back -- ) if ( same( kept[ back ], list[ i ] ) ) { at = back; break; }
		if ( at < 0 ) kept[ at = count ++ ] = list[ i ];
		index[ i ] = at;

	}

	const part = new BufferGeometry();
	for ( const { name, from, size } of names ) {

		// Directions as whole numbers of 1/127, four to a point so they start on a whole word.
		const direction = name === 'normal' && size === 3 && from.array instanceof Float32Array;
		if ( direction ) {

			const to = new Int8Array( count * 4 );
			for ( let i = 0; i < count; i ++ ) {

				to[ i * 4 ] = Math.round( from.getX( kept[ i ] ) * 127 );
				to[ i * 4 + 1 ] = Math.round( from.getY( kept[ i ] ) * 127 );
				to[ i * 4 + 2 ] = Math.round( from.getZ( kept[ i ] ) * 127 );

			}

			part.setAttribute( name, new BufferAttribute( to, 4, true ) );
			continue;

		}

		const less = size === 3 && from.array instanceof Float32Array ? SMALL[ name ] : null;
		if ( less && kept.subarray( 0, count ).every( at => less.fits( from.array[ at * 3 ] ) && less.fits( from.array[ at * 3 + 1 ] ) && less.fits( from.array[ at * 3 + 2 ] ) ) ) {

			const to = new less.Type( count * 4 );
			for ( let i = 0; i < count; i ++ ) for ( let k = 0; k < 3; k ++ ) to[ i * 4 + k ] = Math.round( from.array[ kept[ i ] * 3 + k ] * less.times );
			part.setAttribute( name, new BufferAttribute( to, 4, less.normalized ) );
			continue;

		}

		const to = new ( from.isInterleavedBufferAttribute ? Float32Array : from.array.constructor )( count * size );
		if ( from.isInterleavedBufferAttribute ) for ( let i = 0; i < count; i ++ ) for ( let k = 0; k < size; k ++ ) to[ i * size + k ] = from.getComponent( kept[ i ], k );
		else for ( let i = 0; i < count; i ++ ) for ( let k = 0; k < size; k ++ ) to[ i * size + k ] = from.array[ kept[ i ] * size + k ];
		part.setAttribute( name, new BufferAttribute( to, size, from.isInterleavedBufferAttribute ? false : from.normalized ) );

	}

	part.setIndex( new BufferAttribute( count > 65535 ? index : Uint16Array.from( index ), 1 ) );
	return part;

}
