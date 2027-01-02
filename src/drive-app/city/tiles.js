import { BufferAttribute, BufferGeometry, Group, Mesh, Sphere, Vector3, Box3 } from 'three';
import { bytesOf } from './arrivals.js';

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
// What's too fine to be made out from far off, and the share of the range it's drawn to: a curb's 15 cm is less
// than a pixel high at 600 m. (From the air they're drawn further, by how high the camera is: HIGH times that.)
const FINE = { 'shop joinery': 0.17, gutters: 0.27, curbs: 0.3, 'shop signs': 0.4, awnings: 0.4, goals: 0.4, lines: 0.42, crossings: 0.42, piles: 0.45, rails: 0.45, 'track beds': 0.55, parapets: 0.55 };
const HIGH = 5;

// skip: names of meshes to leave whole. shared: names of meshes whose points something still
// changes by their place in the whole (shops.js's signs): their squares share them, as they are.
// drop: each whole mesh's numbers let go as soon as it's cut (nothing else is to look at them: square-shapes.js).
// purse: how much may be sent to the graphics card this frame (arrivals.js); no limit without one.
export function tileCity( root, { skip = new Set(), shared = new Set( [ 'shop signs' ] ), purse = null, drop = false } = {} ) {

	const found = [], cutAlready = [];
	root.traverse( o => {

		if ( o.userData.cut === 'new' ) cutAlready.push( o );
		if ( ! o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || skip.has( o.name ) || o.userData.square ) return;
		// (One that's only there to be run into isn't drawn, whole or cut.)
		if ( ! o.visible ) return;
		if ( ! o.geometry?.attributes.position || o.geometry.attributes.position.count < BIG ) return;
		if ( o.geometry.groups.length > 1 || Array.isArray( o.material ) ) return;
		found.push( o );

	} );

	const tiles = [];
	// The squares never move: their matrices are worked out once, not walked every frame.
	const settle = group => {

		group.parent.updateWorldMatrix( true, false );
		group.updateMatrixWorld( true );
		group.updateMatrixWorld = () => {};
		group.isStill = true;
		group.userData.cut = 'done';
		group.children.forEach( tile => {

			tiles.push( tile );
			if ( ! purse ) return;
			// (What's really been drawn, not only near enough to be. `unsent`: for shade.js, which draws them too.)
			tile.userData.unsent = true;
			tile.onBeforeRender = tile.onBeforeShadow = () => { tile.userData.held = true; tile.userData.unsent = false; };

		} );

	};
	// (Those cut in the background: square-shapes.js.)
	cutAlready.forEach( settle );
	for ( const mesh of found ) {

		const own = ! shared.has( mesh.name );
		const group = cut( mesh, own );
		mesh.parent.add( group );
		mesh.removeFromParent();
		// (Whole, it's only been in the page: nothing of it is on the graphics card.)
		if ( own ) mesh.geometry.dispose();
		if ( own && drop ) { mesh.geometry.attributes = {}; mesh.geometry.index = null; }
		settle( group );

	}

	// (`update` below keeps this function's names alive: without this, every mesh as it was whole.)
	found.length = cutAlready.length = 0;

	let last = - Infinity, waiting = false, shown = [];
	const about = new Sphere();
	return {
		tiles,
		// Hide the squares further than `range` m from `at` (a camera's position), a few times a second.
		// `up`: how high it is over the ground.
		update( at, range, up = 0, now = performance.now() ) {

			for ( const tile of shown ) tile.frustumCulled = true;
			shown = [];
			if ( now - last < 250 && ! waiting ) return;
			last = now;
			waiting = false;
			const coming = [];
			for ( const tile of tiles ) {

				const s = tile.geometry.boundingSphere, away = s.center.distanceTo( at ) - s.radius;
				const fine = FINE[ tile.name ], reach = fine ? Math.min( range, Math.max( range * fine, up * HIGH ) ) : range;
				tile.visible = away < reach;
				if ( tile.visible ) {

					if ( ! purse ) tile.userData.held = true;
					else if ( ! tile.userData.held && purse.left < Infinity ) {

						// (With a view, those out of it are asked about again next frame. A little beyond it counts.)
						if ( ! purse.view || purse.view.intersectsSphere( about.copy( s ).applyMatrix4( tile.matrixWorld ).set( about.center, about.radius + 15 ) ) ) coming.push( { tile, away } );
						else { tile.visible = false; waiting = true; }

					}

				}
				else if ( tile.userData.held && tile.userData.own && away > reach + LET_GO ) {

					// (Its points stay in the page, for rays and for the next time it's drawn.)
					tile.geometry.dispose();
					tile.userData.held = false;
					if ( purse ) tile.userData.unsent = true;

				}

			}

			// The ones the graphics card hasn't got: the nearest first, as many as this frame can send.
			// (Each drawn once wherever it is, so it isn't left to be sent with the rest when you look round.)
			coming.sort( ( a, b ) => a.away - b.away );
			for ( const { tile } of coming ) {

				tile.visible = purse.left > 0;
				if ( ! tile.visible ) { waiting = true; continue; }
				purse.left -= tile.userData.bytes ??= bytesOf( tile.geometry );
				tile.userData.held = true;
				if ( purse.view ) continue;
				tile.frustumCulled = false;
				shown.push( tile );

			}

		},
	};

}

function cut( mesh, own ) {

	const { geometry } = mesh;
	const position = geometry.attributes.position;
	const index = geometry.index;
	const triangles = index ? index.count / 3 : position.count / 3;
	const order = index?.array ?? null, plain = ! position.isInterleavedBufferAttribute && ! position.normalized, spots = plain ? position.array : null, step = position.itemSize;
	mesh.updateMatrix();
	// Which square each triangle is in, then the triangles square by square.
	// (One triangle's is mostly the last one's.)
	const squares = new Map(), square = new Uint16Array( triangles ), counts = [];
	let lastKey = - 1, lastN = 0;
	for ( let t = 0; t < triangles; t ++ ) {

		let x = 0, z = 0;
		for ( let k = t * 3; k < t * 3 + 3; k ++ ) {

			const i = order ? order[ k ] : k;
			x += plain ? spots[ i * step ] : position.getX( i );
			z += plain ? spots[ i * step + 2 ] : position.getZ( i );

		}

		const key = ( Math.floor( x / 3 / SIZE ) + 32768 ) * 65536 + Math.floor( z / 3 / SIZE ) + 32768;
		let n = key === lastKey ? lastN : squares.get( key );
		if ( n === undefined ) {

			squares.set( key, n = counts.length );
			counts.push( 0 );

		}

		lastKey = key;
		lastN = n;
		square[ t ] = n;
		counts[ n ] ++;

	}

	const lists = counts.map( n => new Uint32Array( n * 3 ) ), filled = counts.map( () => 0 );
	for ( let t = 0; t < triangles; t ++ ) {

		const n = square[ t ], list = lists[ n ];
		let at = filled[ n ];
		for ( let k = t * 3; k < t * 3 + 3; k ++ ) list[ at ++ ] = order ? order[ k ] : k;
		filled[ n ] = at;

	}

	const group = new Group();
	group.name = mesh.name;
	group.position.copy( mesh.position );
	group.quaternion.copy( mesh.quaternion );
	group.scale.copy( mesh.scale );
	const box = new Box3(), p = new Vector3();
	// (Which of a square's own points each of an indexed mesh's is, + 1.)
	const mine = own && order ? new Uint32Array( position.count ) : null;
	for ( const [ n, list ] of lists.entries() ) {

		box.makeEmpty();
		if ( plain ) {

			let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = - Infinity, y1 = - Infinity, z1 = - Infinity;
			for ( let k = 0; k < list.length; k ++ ) {

				const i = list[ k ] * step, x = spots[ i ], y = spots[ i + 1 ], z = spots[ i + 2 ];
				if ( x < x0 ) x0 = x; if ( x > x1 ) x1 = x;
				if ( y < y0 ) y0 = y; if ( y > y1 ) y1 = y;
				if ( z < z0 ) z0 = z; if ( z > z1 ) z1 = z;

			}

			box.min.set( x0, y0, z0 );
			box.max.set( x1, y1, z1 );

		} else for ( const i of list ) box.expandByPoint( p.fromBufferAttribute( position, i ) );
		const part = own ? pack( geometry.attributes, list, mine ) : share( geometry.attributes, list );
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
		if ( mesh.userData.opened ) tile.userData.opened = true;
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
// facade's three in 16 bits (the last can be below 0: walls.js turns it back), or in 8 where it's a plain
// piece with no picture (a ledge, a chimney), whose cell is a share from 0 to 1 too. 12 to 20 bytes less a point,
// and a dense square has millions. The first of them that every number fits.
const SMALL = {
	tint: [ { Type: Uint8Array, times: 255, normalized: true, fits: v => v >= 0 && v <= 1 } ],
	facade: [
		{ Type: Uint8Array, times: 1, normalized: false, fits: v => Number.isInteger( v ) && v >= 0 && v < 256 },
		{ Type: Uint16Array, times: 1, normalized: false, fits: v => Number.isInteger( v ) && v > - 1000 && v < 64536 },
	],
	cell: [ { Type: Uint16Array, times: 65535, normalized: true, fits: v => v >= 0 && v <= 1 } ],
};
// And what the open ground's say (ground-materials.js): its colour (with the 1 it's as see-through as, a point
// having to start on a whole word), how much of it is grass and the rest, and which way the street by it runs.
const GROUND = {
	color: { Type: Uint8Array, most: 255 },
	splat: { Type: Uint8Array, most: 255 },
	lay: { Type: Int16Array, most: 32767 },
};
export function pack( attributes, list, mine = null ) {

	const names = Object.keys( attributes ).map( name => ( { name, from: attributes[ name ], size: attributes[ name ].itemSize } ) );
	const plain = names.every( ( { from } ) => ! from.isInterleavedBufferAttribute );
	const kept = new Uint32Array( list.length ), index = new Uint32Array( list.length );
	let count = 0;
	// (Where it is first: nearly always enough to tell two corners apart.)
	const where = plain ? names.find( ( { name } ) => name === 'position' ) ?? names[ 0 ] : null, spots = where?.from.array, wide = where?.size;
	const others = names.filter( o => o !== where ).map( ( { from, size } ) => ( { array: from.array, size } ) );
	const alike = ( a, b ) => {

		for ( let o = 0; o < others.length; o ++ ) {

			const { array, size } = others[ o ];
			for ( let k = 0, i = a * size, j = b * size; k < size; k ++ ) if ( array[ i + k ] !== array[ j + k ] ) return false;

		}

		return true;

	};
	for ( let i = 0; i < list.length; i ++ ) {

		const b = list[ i ];
		let at = mine ? mine[ b ] - 1 : - 1;
		if ( at < 0 ) for ( let back = count - 1, last = Math.max( 0, count - RECENT ); back >= last; back -- ) {

			const a = kept[ back ];
			if ( a !== b ) {

				if ( ! plain ) continue;
				let k = 0;
				while ( k < wide && spots[ a * wide + k ] === spots[ b * wide + k ] ) k ++;
				if ( k < wide || ! alike( a, b ) ) continue;

			}

			at = back;
			break;

		}

		if ( at < 0 ) kept[ at = count ++ ] = b;
		if ( mine ) mine[ b ] = at + 1;
		index[ i ] = at;

	}

	// (Clean for the next square's.)
	if ( mine ) for ( let i = 0; i < list.length; i ++ ) mine[ list[ i ] ] = 0;

	const part = new BufferGeometry();
	for ( const { name, from, size } of names ) {

		// Directions as whole numbers of 1/127, four to a point so they start on a whole word.
		const direction = name === 'normal' && size === 3 && from.array instanceof Float32Array;
		if ( direction ) {

			const to = new Int8Array( count * 4 );
			for ( let i = 0, { array } = from; i < count; i ++ ) for ( let k = 0, at = kept[ i ] * 3; k < 3; k ++ ) to[ i * 4 + k ] = Math.round( ( plain ? array[ at + k ] : from.getComponent( kept[ i ], k ) ) * 127 );

			part.setAttribute( name, new BufferAttribute( to, 4, true ) );
			continue;

		}

		const ground = attributes.splat && from.array instanceof Float32Array ? GROUND[ name ] : null;
		if ( ground ) {

			const to = new ground.Type( count * 4 ).fill( name === 'color' ? ground.most : 0 );
			for ( let i = 0; i < count; i ++ ) for ( let k = 0; k < size; k ++ ) to[ i * 4 + k ] = Math.round( Math.max( - 1, Math.min( 1, from.array[ kept[ i ] * size + k ] ) ) * ground.most );
			part.setAttribute( name, new BufferAttribute( to, 4, true ) );
			continue;

		}

		const every = fits => { for ( let i = 0, { array } = from; i < count; i ++ ) for ( let k = 0, at = kept[ i ] * size; k < size; k ++ ) if ( ! fits( array[ at + k ] ) ) return false; return true; };
		const less = size === ( name === 'cell' ? 2 : 3 ) && from.array instanceof Float32Array ? SMALL[ name ]?.find( ( { fits } ) => every( fits ) ) : null;
		if ( less ) {

			// (Three go in four, to start on a whole word.)
			const wide = size === 3 ? 4 : size, to = new less.Type( count * wide );
			for ( let i = 0; i < count; i ++ ) for ( let k = 0; k < size; k ++ ) to[ i * wide + k ] = Math.round( from.array[ kept[ i ] * size + k ] * less.times );
			part.setAttribute( name, new BufferAttribute( to, wide, less.normalized ) );
			continue;

		}

		const to = new ( from.isInterleavedBufferAttribute ? Float32Array : from.array.constructor )( count * size );
		if ( from.isInterleavedBufferAttribute ) for ( let i = 0; i < count; i ++ ) for ( let k = 0; k < size; k ++ ) to[ i * size + k ] = from.getComponent( kept[ i ], k );
		else for ( let i = 0, { array } = from; i < count; i ++ ) for ( let k = 0, at = kept[ i ] * size; k < size; k ++ ) to[ i * size + k ] = array[ at + k ];
		part.setAttribute( name, new BufferAttribute( to, size, from.isInterleavedBufferAttribute ? false : from.normalized ) );

	}

	part.setIndex( new BufferAttribute( count > 65535 ? index : Uint16Array.from( index ), 1 ) );
	return part;

}
