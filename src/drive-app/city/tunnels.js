import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three';

// Tunnels (place.js's roads marked bored, road[ 6 ]): the road goes on at its own heights through
// the hill (build.js lays it, and leaves the hillside open at the mouths); this lines it: a wall each
// side, solid like a building's, and a roof with a row of lights along it. The roof is only seen,
// not driven on (`cover`, kept out of the colliders): the ground under a car is found by looking
// down from a little above it, and in a tunnel that look would find the roof.
const WALL = new MeshLambertMaterial( { color: 0x9a968d, side: DoubleSide } );
const LIGHT = new MeshBasicMaterial( { color: 0xfff1c8, side: DoubleSide } );
const HIGH = 6.2;

export function buildTunnels( city ) {

	const group = new Group();
	group.name = 'tunnels';
	const walls = [], roofs = [], lights = [];
	const cover = new Group();
	cover.name = 'tunnel-roofs';
	const quad = ( into, a, b, c, d ) => into.push( ...a, ...b, ...c, ...a, ...c, ...d );
	let count = 0;
	for ( const [ line, width, , heights, , , bored ] of city.roads ) {

		if ( ! bored || ! heights || line.length < 4 ) continue;
		count ++;
		const n = line.length / 2, half = width / 2 + 0.9;
		const p = i => [ line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10, heights[ i ] / 10 ];
		// Each point's sideways (left) direction.
		const side = i => {

			const a = p( Math.max( 0, i - 1 ) ), b = p( Math.min( n - 1, i + 1 ) ), len = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
			return [ - ( b[ 1 ] - a[ 1 ] ) / len, ( b[ 0 ] - a[ 0 ] ) / len ];

		};
		// (The scene's x is west.)
		const at = ( i, off, up ) => { const [ x, y, h ] = p( i ), [ sx, sy ] = side( i ); return [ - ( x + sx * off ), h + up, y + sy * off ]; };
		for ( let i = 0; i < n - 1; i ++ ) {

			for ( const off of [ - half, half ] ) quad( walls, at( i, off, - 1 ), at( i + 1, off, - 1 ), at( i + 1, off, HIGH ), at( i, off, HIGH ) );
			quad( roofs, at( i, - half, HIGH ), at( i + 1, - half, HIGH ), at( i + 1, half, HIGH ), at( i, half, HIGH ) );
			quad( lights, at( i, - 0.35, HIGH - 0.05 ), at( i + 1, - 0.35, HIGH - 0.05 ), at( i + 1, 0.35, HIGH - 0.05 ), at( i, 0.35, HIGH - 0.05 ) );

		}

	}

	if ( ! count ) return { group, cover, count };
	const mesh = ( list, material, name ) => {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( list ), 3 ) );
		geometry.computeVertexNormals();
		geometry.computeBoundingSphere();
		const made = new Mesh( geometry, material );
		made.name = name;
		return made;

	};

	group.add( mesh( walls, WALL, 'tunnel-walls' ) );
	cover.add( mesh( roofs, WALL, 'tunnel-roof' ), mesh( lights, LIGHT, 'tunnel-lights' ) );
	return { group, cover, count };

}
