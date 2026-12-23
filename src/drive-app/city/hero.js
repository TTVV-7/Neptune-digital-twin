import { Color, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// The block's own street lamps, for after dark: their heads are the only things of forty points in the
// street's yellow parts (its shops' letters are the same yellow). "glowing": those parts' materials,
// lit by night (main.js).
const HEAD_POINTS = 40;
function lampsOf( scene ) {

	scene.updateMatrixWorld( true );
	const glowing = new Set(), lamps = [], at = new Vector3();
	scene.traverse( o => {

		if ( ! o.isMesh || o.material?.name !== 'Lettering' ) return;
		glowing.add( o.material );
		if ( ! /^Water_Street/.test( o.name ) ) return;
		const { position } = o.geometry.attributes, heads = [];
		for ( let i = 0; i < position.count; i ++ ) {

			at.fromBufferAttribute( position, i ).applyMatrix4( o.matrixWorld );
			let head = heads.find( h => Math.hypot( h.x - at.x, h.z - at.z ) < 0.6 );
			if ( ! head ) heads.push( head = { x: at.x, z: at.z, points: 0, low: Infinity, high: - Infinity } );
			head.points ++;
			head.low = Math.min( head.low, at.y );
			head.high = Math.max( head.high, at.y );

		}

		for ( const h of heads ) if ( h.points === HEAD_POINTS ) lamps.push( { e: - h.x, n: h.z, top: ( h.low + h.high ) / 2 } );

	} );
	for ( const material of glowing ) {

		material.emissive = new Color( 1, 0.72, 0.38 );
		material.emissiveIntensity = 0;

	}

	return { lamps, glowing: [ ...glowing ] };

}

// The ground its own buildings stand on, outlines in the city file's tenths of a metre: whatever the file has on
// it is left out for them. (By where they are, not by their number in the file: that changes as it's remade.)
const GROUND = [
	[ - 7885, - 19865, - 7783, - 19894, - 7869, - 20198, - 7968, - 20171 ],
	[ - 6715, - 20520, - 6607, - 20131, - 6407, - 20187, - 6516, - 20575 ],
	[ - 6748, - 20269, - 6653, - 20295, - 6715, - 20520, - 6808, - 20492 ],
	[ - 7477, - 20515, - 6998, - 20649, - 7009, - 20691, - 7487, - 20558 ],
	[ - 7631, - 20559, - 7611, - 20478, - 7477, - 20515, - 7487, - 20558, - 7548, - 20541, - 7559, - 20579 ],
	[ - 7018, - 20720, - 6998, - 20649, - 6951, - 20662, - 6971, - 20734 ],
	[ - 8121, - 20332, - 7817, - 20420, - 7827, - 20462, - 7931, - 20838, - 8086, - 20791, - 8236, - 20749 ],
	[ - 7783, - 19894, - 7776, - 19862, - 7686, - 19886, - 7780, - 20222, - 7869, - 20198 ],
	[ - 8070, - 20144, - 7962, - 19751, - 7862, - 19779, - 7968, - 20171 ],
	[ - 7780, - 20222, - 7686, - 19886, - 7583, - 19917, - 7676, - 20251 ],
	[ - 7464, - 20284, - 7290, - 20333, - 7297, - 20359, - 7471, - 20310 ],
	[ - 6875, - 21136, - 6766, - 20716, - 6580, - 20765, - 6689, - 21186 ],
	[ - 6961, - 21042, - 6951, - 21044, - 6877, - 20762, - 6885, - 20760, - 6866, - 20687, - 6766, - 20716, - 6785, - 20786, - 6795, - 20784, - 6870, - 21068, - 6858, - 21071, - 6875, - 21136, - 6977, - 21107 ],
	[ - 7047, - 21002, - 7034, - 21007, - 6970, - 20772, - 6982, - 20769, - 6951, - 20662, - 6866, - 20687, - 6885, - 20760, - 6898, - 20756, - 6973, - 21039, - 6961, - 21042, - 6977, - 21107, - 7069, - 21080 ],
	[ - 7676, - 20251, - 7579, - 19900, - 7503, - 19920, - 7496, - 19901, - 7390, - 19927, - 7499, - 20303 ],
];
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > y ) !== ( ring[ j + 1 ] > y ) && x < ( ring[ j ] - ring[ i ] ) * ( y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) hit = ! hit; return hit; };

/** The numbers of the buildings the block stands in place of: those that start near the ground and are mostly on its own. */
export function replacedBy( buildings ) {

	const found = new Set(), xs = GROUND.flat().filter( ( v, i ) => i % 2 === 0 ), west = Math.min( ...xs ), east = Math.max( ...xs );
	buildings.forEach( ( [ ring, base ], index ) => {

		if ( base > 30 || ring[ 0 ] < west - 1000 || ring[ 0 ] > east + 1000 ) return;
		const x = ring.filter( ( v, i ) => i % 2 === 0 ), y = ring.filter( ( v, i ) => i % 2 ), x0 = Math.min( ...x ), y0 = Math.min( ...y ), w = Math.max( ...x ) - x0, h = Math.max( ...y ) - y0;
		let on = 0, of = 0;
		for ( let i = 0; i < 100; i ++ ) {

			const e = x0 + ( i % 10 + 0.5 ) / 10 * w, n = y0 + ( Math.floor( i / 10 ) + 0.5 ) / 10 * h;
			if ( ! inside( ring, e, n ) ) continue;
			of ++;
			if ( GROUND.some( own => inside( own, e, n ) ) ) on ++;

		}

		if ( of && on / of > 0.6 ) found.add( index );

	} );
	return found;

}

export async function loadHero( city, shadows ) {

	if ( city.id !== 'vancouver' ) return;
	try {

		const { scene } = await new GLTFLoader().loadAsync( '/cities/kit/hero-gastown.glb' );
		scene.traverse( o => { if ( o.isMesh ) o.castShadow = o.receiveShadow = shadows; } );
		return { scene, ...lampsOf( scene ) };

	} catch ( err ) {

		console.warn( 'City Drive: no Gastown block', err );

	}

}
