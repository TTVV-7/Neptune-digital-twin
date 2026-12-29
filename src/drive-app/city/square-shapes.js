// A square's ground, streets and buildings carried from the background worker that shapes them
// (place-worker.js) to the page that draws them: that's seconds of work for a dense square, and done on the
// page it froze the drive each time the next square was built. The arrays are handed over, not copied, already
// cut into tiles.js's squares; the page only gives them their materials.
import { Box3, BufferAttribute, BufferGeometry, Group, Mesh, Sphere, Vector2, Vector3 } from 'three';
import { finishSquare, materialOf, openUp, orderOf } from './build.js';
import { whole } from './slices.js';
import { tileCity } from './tiles.js';

// In the worker: a built square ( buildCity's or buildOutskirt's answer, `bare` ) as { made, buffers }: what to
// send, and what of it to hand over.
export function packSquare( built ) {

	const buffers = new Set();
	// (The painted lines and the roofs too, not only what's driven on, let open over a tunnel's ramps.)
	openUp( built.group, built.under.openings );
	tileCity( built.group, { drop: true } );
	const shape = mesh => {

		const { attributes, index, boundingBox: b, boundingSphere: s } = mesh.geometry;
		const list = Object.entries( attributes ).map( ( [ name, a ] ) => { buffers.add( a.array.buffer ); return [ name, a.array, a.itemSize, a.normalized ]; } );
		if ( index ) buffers.add( index.array.buffer );
		return { list, index: index?.array ?? null, box: [ ...b.min, ...b.max ], ball: [ ...s.center, s.radius ] };

	};
	const meshes = [];
	const take = ( parent, on ) => {

		for ( const o of parent.children ) {

			const first = o.isMesh ? o : o.userData.cut ? o.children[ 0 ] : null, part = first?.material.userData.part;
			// (No part: the tunnels', which the page makes itself.)
			if ( part ) meshes.push( { on, name: o.name, part, whole: o.isMesh, shapes: o.isMesh ? [ shape( o ) ] : o.children.map( shape ) } );

		}

	};
	take( built.colliders, 'colliders' );
	take( built.group, 'group' );

	// The footprints' corners in one array; the parkades' decks by which footprint is theirs.
	const { footprints } = built, corners = new Float64Array( footprints.reduce( ( n, f ) => n + f.p.length, 0 ) * 2 ), which = new Map();
	let at = 0;
	const outlines = footprints.map( ( { p, ...rest }, i ) => {

		which.set( p, i );
		for ( const v of p ) { corners[ at ++ ] = v.x; corners[ at ++ ] = v.y; }
		return { ...rest, corners: p.length };

	} );
	buffers.add( corners.buffer );
	const { town, paving, lived } = built;
	if ( town ) buffers.add( town.buffer ).add( paving.buffer ).add( lived.buffer );
	return {
		made: { meshes, corners, outlines, region: footprints.region ?? null, decks: ( footprints.decks ?? [] ).map( ( { p, ...rest } ) => ( { ...rest, of: which.get( p ) } ) ), crossings: built.crossings, walked: !! built.onWalk, scraps: built.onWalk?.scraps ?? null, town, paving, lived },
		buffers: [ ...buffers ],
	};

}

// A first square's two halves (buildCity's `only`: its ground and streets, its buildings), as one.
export const joined = ( { made: ground }, { made: walls } ) => ( { ...walls, meshes: [ ...ground.meshes, ...walls.meshes ], crossings: ground.crossings, walked: ground.walked, scraps: ground.scraps, town: ground.town, paving: ground.paving, lived: ground.lived } );

/**
 * On the page: what packSquare sent, as buildCity (`sea`: the first square) or buildOutskirt would answer it.
 * Its meshes' squares are filed with the rest by the next tileCity().
 */
export const raiseSquare = ( ...args ) => whole( raiseParts( ...args ) );

// The same, a part at a time (slices.js).
export function* raiseParts( city, made, { look = null, sea = false } = {} ) {

	let at = 0;
	const { corners } = made;
	const footprints = made.outlines.map( ( { corners: count, ...rest } ) => {

		const p = [];
		for ( let i = 0; i < count; i ++ ) p.push( new Vector2( corners[ at ++ ], corners[ at ++ ] ) );
		return { p, ...rest };

	} );
	if ( sea ) footprints.region = made.region;
	if ( sea ) footprints.decks = made.decks.map( ( { of, ...rest } ) => ( { p: footprints[ of ].p, ...rest } ) );
	const built = yield* finishSquare( city, { ...made, footprints }, { sea } );

	const materials = {};
	for ( const { on, name, part, whole, shapes } of made.meshes ) {

		yield;
		const material = materials[ part ] ??= materialOf( part, look );
		const meshes = shapes.map( ( { list, index, box, ball } ) => {

			const geometry = new BufferGeometry();
			for ( const [ key, array, size, normalized ] of list ) geometry.setAttribute( key, new BufferAttribute( array, size, normalized ) );
			if ( index ) geometry.setIndex( new BufferAttribute( index, 1 ) );
			geometry.boundingBox = new Box3( new Vector3( ...box.slice( 0, 3 ) ), new Vector3( ...box.slice( 3 ) ) );
			geometry.boundingSphere = new Sphere( new Vector3( ...ball.slice( 0, 3 ) ), ball[ 3 ] );
			const mesh = Object.assign( new Mesh( geometry, material ), { name, renderOrder: orderOf( material ) } );
			mesh.userData.opened = true;
			return mesh;

		} );
		if ( whole ) { built[ on ].add( meshes[ 0 ] ); continue; }
		const group = new Group();
		group.name = name;
		group.userData.cut = 'new';
		for ( const tile of meshes ) { Object.assign( tile.userData, { square: true, own: true } ); group.add( tile ); }
		built[ on ].add( group );

	}

	return built;

}
