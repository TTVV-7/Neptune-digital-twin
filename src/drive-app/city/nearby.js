import { Box3 } from 'three';

// A listed city is thousands of squares (tiles.js), and driving casts several short rays a frame: each
// ray used to ask every square whether it was near, some 5 ms a frame. This files the squares under
// the parts of the map they reach over, so a ray only asks those it passes over.

const CELL = 100;
const box = new Box3();
const cellKey = ( x, z ) => ( x + 32768 ) * 65536 + z + 32768;

// `root`: the group rays are cast at. Its squares are filed as they are now: call again once more
// are cut (squares never move). Whatever isn't a square is asked as ever.
export function fileSquares( root ) {

	const cells = new Map(), filed = new Set(), asked = new Map();
	let ray = 0;
	root.traverse( o => {

		if ( ! o.userData.square || ! o.parent ) return;
		if ( ! o.geometry.boundingBox ) o.geometry.computeBoundingBox();
		box.copy( o.geometry.boundingBox ).applyMatrix4( o.matrixWorld );
		filed.add( o );
		for ( let x = Math.floor( box.min.x / CELL ); x <= Math.floor( box.max.x / CELL ); x ++ ) for ( let z = Math.floor( box.min.z / CELL ); z <= Math.floor( box.max.z / CELL ); z ++ ) {

			const key = cellKey( x, z );
			if ( cells.has( key ) ) cells.get( key ).push( o );
			else cells.set( key, [ o ] );

		}

	} );
	// (A group of nothing but squares needn't be gone into at all.)
	const all = new Set();
	for ( const o of filed ) if ( o.parent.children.every( child => filed.has( child ) ) ) all.add( o.parent );

	const ask = ( o, raycaster, hits ) => ! o.layers.test( raycaster.layers ) || o.raycast( raycaster, hits ) !== false;
	const others = ( o, raycaster, hits ) => {

		for ( const child of o.children ) {

			if ( filed.has( child ) || ( all.has( child ) && child.children.length <= child.userData.squares ) ) continue;
			if ( ask( child, raycaster, hits ) ) others( child, raycaster, hits );

		}

	};
	for ( const group of all ) group.userData.squares = group.children.length;

	root.raycast = ( raycaster, hits ) => {

		const { origin, direction } = raycaster.ray, far = raycaster.far;
		// (One that goes far across the map, a tap on the picture say, goes the old way.)
		if ( ! ( Math.hypot( direction.x, direction.z ) * far < 400 ) ) return undefined;
		others( root, raycaster, hits );
		const x = origin.x + direction.x * far, z = origin.z + direction.z * far;
		const x0 = Math.floor( Math.min( origin.x, x ) / CELL ), x1 = Math.floor( Math.max( origin.x, x ) / CELL );
		const z0 = Math.floor( Math.min( origin.z, z ) / CELL ), z1 = Math.floor( Math.max( origin.z, z ) / CELL );
		ray ++;
		for ( let i = x0; i <= x1; i ++ ) for ( let j = z0; j <= z1; j ++ ) for ( const o of cells.get( cellKey( i, j ) ) ?? [] ) {

			if ( asked.get( o ) === ray ) continue;
			asked.set( o, ray );
			// (Taken out of the city since: not there to be hit.)
			if ( o.parent?.parent ) ask( o, raycaster, hits );

		}

		return false;

	};
	return { filed: filed.size };

}
