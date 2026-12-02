import { DataTexture, FloatType, NearestFilter, RGBAFormat, Vector4 } from 'three';
import { CELL } from './terrain.js';

// Straight walls behind shoring. The terrain is a grid of heights 0.5 m apart, so it draws a
// pit's vertical side as a steep face about 1 m wide centred on the side's line, which keeps the
// pit's volume. In a shored pit that face would stand in front of the shoring: soil up to half the
// depth at the foot of the trench box panels, and over the lower half of a sheet-piled wall. So
// where a side is shored, the terrain's vertex shader moves the nodes of that face onto the back
// of the shoring, those in the pit down to its floor (as far as it's dug) and those outside up to
// the rim: the wall goes straight up behind the shoring and the floor runs flat to it. Only the
// drawing changes. Volumes, walking, clicking and the mask over Google's tiles still use the face.
//
// Each side of a pit is given on its own (excavation-design.js numbers them: 1 front, 2 right,
// 3 back, 4 left), as a pit may be shored on some sides and sloped or stepped on the others. The
// terrain eases a vertical side across its line by multiplying whatever depth the other sides
// leave there (depthAt in excavation-design.js), so dividing by the nearest vertical side's easing
// gives back the depth as if that side were sharp: the floor, or the face of a slope or of benches
// that runs on up to a wall standing in its wing. A sloped or stepped side is never moved, and a
// wall next to one is shored only as far as that side's top edge, where the ground is still dug.

// Pits drawn this way at once; any more keep the steep face. Six vectors each: 192, inside the 256
// a vertex shader can always have (WebGL 2) with the material's own.
const MAX_PITS = 32;
const PER_PIT = 6;
// Nodes this far either side of a shored side's line are moved onto it: further than a cell's
// diagonal (0.71 m), so no triangle reaches from beyond the band on one side to the other.
const BAND = 0.75;
// A wall shored round a corner (another shored side beside it) takes in the corner's outside too,
// as far as the band goes.
export const CORNER_REACH = BAND + CELL;
// Where a side isn't vertical its line is put this far away, out of every test (1.0e9 in the
// shader too).
const FAR = 1e9;

// A pit drawn by its points has any number of edges, so its walls are given in a texture rather
// than as four sides: a row of shapes ({ x, z, r² beyond which nothing is moved, rim }), a row of
// where each shape's points start in the third row, how many it has and which way round they go,
// and a row of points (world x and z, how far behind the edge from it the shoring's back is, and 1
// if that edge is vertical plus 2 if it's shored). Up to 16 shaped pits at once, 256 points in all;
// any more keep the steep face.
const MAX_SHAPES = 16;
const MAX_CORNERS = 256;
// A shored pipe trench is given leg by leg (trenches.js): each leg's centreline ends (world x and z),
// its half width, how far behind the cut line the shoring's back is, its length, and the floor's
// level and the ground's at each end, and how far its line runs on past each end on the outside of
// a square-cornered bend (slide rail, sheet piles). A node within the band of a wall goes onto the
// back of the
// nearer wall: down to the floor if it's dug (the trench's cut eases across a cell, so the nodes
// just outside it are dug too), at its own height if it isn't. The walls go straight up and the
// floor runs flat between them, where the grid draws a trench narrower than two cells as a V. Up to
// 64 legs at once; any more keep the V.
const MAX_LEGS = 64;

const GLSL = /* glsl */`
uniform vec4 twinShore[ ${ MAX_PITS * PER_PIT } ];
uniform int twinShoreCount;
uniform sampler2D twinShoreShapes;
uniform int twinShoreShapeCount;
uniform sampler2D twinShoreLegs;
uniform int twinShoreLegCount;

float twinShoreEase( float x ) {

	return smoothstep( - ${ CELL.toFixed( 3 ) }, ${ CELL.toFixed( 3 ) }, x );

}

// Moves a node (world position) onto the shored walls of a pit it's next to. True if the ground
// there is to be lit as flat: the node moved, or a neighbour of one did. The loop only finds the
// pit (most nodes are near none, and pass every pit in a few operations); the moving is done once,
// after it.
bool twinShoreNode( inout vec3 p ) {

	int pit = - 1;
	float u = 0.0;
	float v = 0.0;
	vec4 e = vec4( 0.0 );
	vec4 along = vec4( 0.0 );
	for ( int i = 0; i < ${ MAX_PITS }; i ++ ) {

		if ( i >= twinShoreCount ) break;
		// The centre, the square of the distance from it beyond which nothing is moved, and the rim;
		// the turn, and the half sizes of the middle, inside the band along every shored side, where
		// nothing is moved either; then for each side: where its line is from the centre (FAR if it
		// isn't vertical), how far behind the line the shoring's back is, and the stretch along the
		// side that's shored (from > to: none).
		vec4 a = twinShore[ ${ PER_PIT } * i ];
		vec2 d = p.xz - a.xy;
		if ( dot( d, d ) > a.z ) continue;
		vec4 b = twinShore[ ${ PER_PIT } * i + 1 ];
		// Across the width and along the length, as insideRect in terrain.js.
		float pu = - d.x * b.x - d.y * b.y;
		float pv = - d.x * b.y + d.y * b.x;
		if ( abs( pu ) < b.z && abs( pv ) < b.w ) continue;
		vec4 s1 = twinShore[ ${ PER_PIT } * i + 2 ];
		vec4 s2 = twinShore[ ${ PER_PIT } * i + 3 ];
		vec4 s3 = twinShore[ ${ PER_PIT } * i + 4 ];
		vec4 s4 = twinShore[ ${ PER_PIT } * i + 5 ];
		// How far in from each side's line (front, right, back, left), and whether it's along the
		// stretch that's shored.
		vec4 pe = vec4( s1.x - pv, s2.x - pu, s3.x + pv, s4.x + pu );
		vec4 t = vec4( pu, pv, pu, pv );
		vec4 on = step( vec4( s1.z, s2.z, s3.z, s4.z ), t ) * step( t, vec4( s1.w, s2.w, s3.w, s4.w ) );
		if ( dot( on * step( abs( pe ), vec4( ${ ( BAND + CELL ).toFixed( 3 ) } ) ), vec4( 1.0 ) ) == 0.0 ) continue;
		pit = i;
		u = pu;
		v = pv;
		e = pe;
		along = on;
		break;

	}

	if ( pit < 0 ) return false;
	vec4 snap = along * step( abs( e ), vec4( ${ BAND.toFixed( 3 ) } ) );
	if ( dot( snap, vec4( 1.0 ) ) == 0.0 ) return true;
	vec4 a = twinShore[ ${ PER_PIT } * pit ];
	vec4 b = twinShore[ ${ PER_PIT } * pit + 1 ];
	float rim = a.w;
	vec4 s1 = twinShore[ ${ PER_PIT } * pit + 2 ];
	vec4 s2 = twinShore[ ${ PER_PIT } * pit + 3 ];
	vec4 s3 = twinShore[ ${ PER_PIT } * pit + 4 ];
	vec4 s4 = twinShore[ ${ PER_PIT } * pit + 5 ];
	float inside = min( min( e.x, e.y ), min( e.z, e.w ) );
	if ( inside >= 0.0 ) {

		// In the pit. The face's height is the depth there eased across the nearest vertical side,
		// which gives that depth back; down to it, eased only across the vertical sides that aren't
		// shored here (an open end).
		float dug = ( rim - p.y ) / twinShoreEase( inside );
		vec4 open = mix( e, vec4( 1.0e9 ), snap );
		p.y = rim - dug * twinShoreEase( min( min( open.x, open.y ), min( open.z, open.w ) ) );

	} else p.y = max( p.y, rim );

	// Onto the back of the front or back side, and of the right or left (the nearer of a pair).
	if ( snap.x + snap.z > 0.0 ) v = snap.x > 0.0 && ( snap.z == 0.0 || abs( e.x ) <= abs( e.z ) ) ? s1.x + s1.y : - ( s3.x + s3.y );
	if ( snap.y + snap.w > 0.0 ) u = snap.y > 0.0 && ( snap.w == 0.0 || abs( e.y ) <= abs( e.w ) ) ? s2.x + s2.y : - ( s4.x + s4.y );
	p.xz = a.xy + vec2( - u * b.x - v * b.y, - u * b.y + v * b.x );
	return true;

}

// The same for a pit drawn by its points: a node within the band of a shored edge's line, along it
// (or round its ends as far as the band), goes onto the back of that edge's shoring, or of the two
// edges' at a corner, down to the dug depth inside the pit or up to the rim outside it. Inside, as
// for a rectangle, the depth there eased across the nearest vertical edge gives the depth back,
// which is eased again across the vertical edges that aren't shored here.
bool twinShoreShape( inout vec3 p ) {

	for ( int i = 0; i < ${ MAX_SHAPES }; i ++ ) {

		if ( i >= twinShoreShapeCount ) break;
		vec4 head = texelFetch( twinShoreShapes, ivec2( i, 0 ), 0 );
		vec2 d = p.xz - head.xy;
		if ( dot( d, d ) > head.z ) continue;
		vec4 span = texelFetch( twinShoreShapes, ivec2( i, 1 ), 0 );
		int first = int( span.x );
		int count = int( span.y );
		bool inside = false;
		float vertical = 1.0e9;
		float open = 1.0e9;
		// The nearest shored edges' lines within the band: their points, directions and backs.
		int found = 0;
		vec2 a1 = vec2( 0.0 ), n1 = vec2( 0.0 ), a2 = vec2( 0.0 ), n2 = vec2( 0.0 );
		float near = 1.0e9;
		for ( int k = 0; k < ${ MAX_CORNERS }; k ++ ) {

			if ( k >= count ) break;
			vec4 a = texelFetch( twinShoreShapes, ivec2( first + k, 2 ), 0 );
			vec4 b = texelFetch( twinShoreShapes, ivec2( first + ( k + 1 == count ? 0 : k + 1 ), 2 ), 0 );
			vec2 ab = b.xy - a.xy;
			float len = length( ab );
			vec2 dir = ab / max( len, 1.0e-6 );
			float along = dot( p.xz - a.xy, dir );
			float dist = length( p.xz - a.xy - dir * clamp( along, 0.0, len ) );
			if ( ( b.y > p.z ) != ( a.y > p.z ) && p.x < ( a.x - b.x ) * ( p.z - b.y ) / ( a.y - b.y ) + b.x ) inside = ! inside;
			float flags = a.w;
			bool shored = flags >= 2.0;
			bool upright = mod( flags, 2.0 ) >= 1.0;
			vec2 inward = span.z * vec2( - dir.y, dir.x );
			float line = dot( p.xz - a.xy, inward );
			bool snaps = shored && abs( line ) < ${ BAND.toFixed( 3 ) } && along > - ${ CORNER_REACH.toFixed( 3 ) } && along < len + ${ CORNER_REACH.toFixed( 3 ) };
			if ( shored && abs( line ) < ${ ( BAND + CELL ).toFixed( 3 ) } && along > - ${ CORNER_REACH.toFixed( 3 ) } && along < len + ${ CORNER_REACH.toFixed( 3 ) } ) near = min( near, abs( line ) );
			if ( upright ) vertical = min( vertical, dist );
			if ( snaps ) {

				// Onto the line the shoring's back is on, behind the edge.
				vec2 at = a.xy - inward * a.z;
				if ( found == 0 ) {

					a1 = at;
					n1 = inward;

				} else {

					a2 = at;
					n2 = inward;

				}

				found = min( found + 1, 2 );

			} else if ( upright ) open = min( open, dist );

		}

		if ( near > 1.0e8 ) continue;
		if ( found == 0 ) return true;
		float rim = head.w;
		if ( inside ) {

			float dug = ( rim - p.y ) / twinShoreEase( vertical );
			p.y = rim - dug * twinShoreEase( open > 1.0e8 ? 1.0e9 : open );

		} else p.y = max( p.y, rim );

		if ( found == 1 ) p.xz -= n1 * dot( p.xz - a1, n1 );
		else {

			// Where the two lines meet.
			vec2 t1 = vec2( n1.y, - n1.x );
			float facing = dot( t1, n2 );
			if ( abs( facing ) > 1.0e-6 ) p.xz = a1 + t1 * ( dot( a2 - a1, n2 ) / facing );
			else p.xz -= n1 * dot( p.xz - a1, n1 );

		}

		return true;

	}

	return false;

}

// The same for a shored trench's legs: within a leg's length, a node within the band of a wall goes
// onto the back of the nearer wall, down to the floor there if it's dug (more than 0.1 m below the
// ground along the centreline), at its own height if not. Round a bend and past the ends the ground
// is left as dug.
bool twinShoreLeg( inout vec3 p ) {

	for ( int i = 0; i < ${ MAX_LEGS }; i ++ ) {

		if ( i >= twinShoreLegCount ) break;
		vec4 ends = texelFetch( twinShoreLegs, ivec2( i, 0 ), 0 );
		vec4 size = texelFetch( twinShoreLegs, ivec2( i, 1 ), 0 );
		vec2 dir = ( ends.zw - ends.xy ) / max( size.z, 1.0e-6 );
		vec2 d = p.xz - ends.xy;
		float along = dot( d, dir );
		float across = d.x * dir.y - d.y * dir.x;
		float beyond = abs( across ) - size.x;
		if ( beyond > ${ BAND.toFixed( 3 ) } ) continue;
		// On the outside of a square bend, on past the end to the corner, and outside the wall a band
		// further, round the corner.
		vec4 past = texelFetch( twinShoreLegs, ivec2( i, 3 ), 0 );
		float corner = ${ BAND.toFixed( 3 ) } * step( 0.0, beyond );
		float before = step( 1.0e-6, past.y * across ) * ( past.x + corner * step( 1.0e-6, past.x ) );
		float after = step( 1.0e-6, past.w * across ) * ( past.z + corner * step( 1.0e-6, past.z ) );
		if ( along < - before || along > size.z + after ) continue;
		vec4 levels = texelFetch( twinShoreLegs, ivec2( i, 2 ), 0 );
		float t = clamp( along / max( size.z, 1.0e-6 ), 0.0, 1.0 );
		float ground = mix( levels.z, levels.w, t );
		// Round the outside of the corner, beyond the walls: the ground, not dug.
		if ( along < - past.x || along > size.z + past.z ) p.y = max( p.y, ground );
		else if ( p.y < ground - 0.1 ) p.y = mix( levels.x, levels.y, t );
		else if ( beyond < 0.0 ) return false;

		p.xz = ends.xy + dir * along + vec2( dir.y, - dir.x ) * sign( across + 1.0e-6 ) * ( size.x + size.y );
		return true;

	}

	return false;

}
`;

// Chains onto the terrain's surface material, as hideUnderEarthworks (terrain.js) does onto
// Google's. Returns set( pits ), with each pit as { east, north, heading, rim, sides }: sides in the
// order 1-4 (front, right, back, left), each { line, back, from, to }: line is how far the side's
// line is from the centre (null where it isn't vertical: sloped or stepped), back how far behind
// it the shoring's back is (negative: in front), from and to the stretch along it that's shored
// (u for the front and back, v for the right and left; null: not shored).
export function shoreTheGround( terrain ) {

	const material = terrain.material;
	const shapes = new DataTexture( new Float32Array( MAX_CORNERS * 3 * 4 ), MAX_CORNERS, 3, RGBAFormat, FloatType );
	shapes.magFilter = shapes.minFilter = NearestFilter;
	shapes.needsUpdate = true;
	const legs = new DataTexture( new Float32Array( MAX_LEGS * 4 * 4 ), MAX_LEGS, 4, RGBAFormat, FloatType );
	legs.magFilter = legs.minFilter = NearestFilter;
	legs.needsUpdate = true;
	const uniforms = {
		twinShore: { value: Array.from( { length: MAX_PITS * PER_PIT }, () => new Vector4() ) },
		twinShoreCount: { value: 0 },
		twinShoreShapes: { value: shapes },
		twinShoreShapeCount: { value: 0 },
		twinShoreLegs: { value: legs },
		twinShoreLegCount: { value: 0 },
	};
	const previous = material.onBeforeCompile;
	material.onBeforeCompile = ( shader, renderer ) => {

		previous?.call( material, shader, renderer );
		Object.assign( shader.uniforms, uniforms );
		// The terrain's chunks are placed in world units without turning or scaling, so a move in
		// the world is the same move in the mesh.
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>\n${ GLSL }` )
			.replace( '#include <beginnormal_vertex>', [
				'#include <beginnormal_vertex>',
				'vec3 twinShoreFrom = ( modelMatrix * vec4( position, 1.0 ) ).xyz;',
				'vec3 twinShoreTo = twinShoreFrom;',
				'if ( twinShoreNode( twinShoreTo ) || twinShoreShape( twinShoreTo ) || twinShoreLeg( twinShoreTo ) ) objectNormal = vec3( 0.0, 1.0, 0.0 );',
			].join( '\n' ) )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\ntransformed += twinShoreTo - twinShoreFrom;' );

	};
	const key = material.customProgramCacheKey.bind( material );
	material.customProgramCacheKey = () => `${ key() }+shoring`;
	material.needsUpdate = true;

	return {
		uniforms,
		// Shaped pits (shapes: [ { rim, points: [ [ x, z ] ] in the world, edges: [ { back, vertical,
		// shored } ] for the edge from each point } ]), in the texture.
		setShapes( list ) {

			const data = shapes.image.data;
			data.fill( 0 );
			let first = 0;
			let count = 0;
			for ( const { rim, points, edges } of list ) {

				if ( count === MAX_SHAPES || first + points.length > MAX_CORNERS ) break;
				// The middle, and how far from it a node can be moved: past the furthest point by the band.
				const xs = points.map( p => p[ 0 ] ), zs = points.map( p => p[ 1 ] );
				const middle = [ ( Math.min( ...xs ) + Math.max( ...xs ) ) / 2, ( Math.min( ...zs ) + Math.max( ...zs ) ) / 2 ];
				const reach = Math.max( ...points.map( p => Math.hypot( p[ 0 ] - middle[ 0 ], p[ 1 ] - middle[ 1 ] ) ) ) + CORNER_REACH + 1;
				// Anticlockwise in x and z, the inside is to the left of each edge: (-dz, dx).
				let twice = 0;
				points.forEach( ( p, k ) => {

					const q = points[ ( k + 1 ) % points.length ];
					twice += p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ];

				} );
				data.set( [ ...middle, reach * reach, rim ], count * 4 );
				data.set( [ first, points.length, twice > 0 ? 1 : - 1, 0 ], ( MAX_CORNERS + count ) * 4 );
				points.forEach( ( p, k ) => data.set( [ p[ 0 ], p[ 1 ], edges[ k ].back, ( edges[ k ].vertical ? 1 : 0 ) + ( edges[ k ].shored ? 2 : 0 ) ], ( 2 * MAX_CORNERS + first + k ) * 4 ) );
				first += points.length;
				count ++;

			}

			shapes.needsUpdate = true;
			uniforms.twinShoreShapeCount.value = count;

		},
		// Shored trenches' legs: [ { a: [ x, z ], b: [ x, z ] (the centreline's ends in the world),
		// half (half the cut's width), back (how far behind the cut line the shoring's back is),
		// floors: [ at a, at b ], grounds: [ at a, at b ], past: [ before a, its side, after b, its
		// side ]: how far the line runs on past each end on the outside of a square bend, and which
		// side that is (+1 where x dz - z dx > 0 going a to b, -1 the other, 0 neither) } ], in the
		// texture.
		setLegs( list ) {

			const data = legs.image.data;
			data.fill( 0 );
			const count = Math.min( list.length, MAX_LEGS );
			for ( let i = 0; i < count; i ++ ) {

				const { a, b, half, back, floors, grounds, past = [ 0, 0, 0, 0 ] } = list[ i ];
				data.set( [ a[ 0 ], a[ 1 ], b[ 0 ], b[ 1 ] ], i * 4 );
				data.set( [ half, back, Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), 0 ], ( MAX_LEGS + i ) * 4 );
				data.set( [ ...floors, ...grounds ], ( 2 * MAX_LEGS + i ) * 4 );
				data.set( past, ( 3 * MAX_LEGS + i ) * 4 );

			}

			legs.needsUpdate = true;
			uniforms.twinShoreLegCount.value = count;

		},
		set( pits ) {

			const values = uniforms.twinShore.value;
			const count = Math.min( pits.length, MAX_PITS );
			for ( let i = 0; i < count; i ++ ) {

				const { east, north, heading, rim, sides } = pits[ i ];
				const rad = heading * Math.PI / 180;
				const turn = [ Math.cos( rad ), Math.sin( rad ) ];
				// Across (u) and along (v), as far out as a node can be moved or lit flat, and as far as
				// the middle reaches without coming within the band of a shored side.
				const reach = [ 0, 0 ];
				const middle = [ FAR, FAR ];
				sides.forEach( ( { line, back, from, to }, n ) => {

					const shored = line !== null && from !== null && to !== null;
					values[ PER_PIT * i + 2 + n ].set( line ?? FAR, back ?? 0, shored ? from : 1, shored ? to : - 1 );
					if ( ! shored ) return;
					// Sides 1 and 3 (front and back) stand across v and run along u; 2 and 4 the other way.
					const out = line + Math.abs( back ) + CORNER_REACH;
					const ends = Math.max( Math.abs( from ), Math.abs( to ) );
					reach[ n % 2 ? 0 : 1 ] = Math.max( reach[ n % 2 ? 0 : 1 ], out );
					reach[ n % 2 ? 1 : 0 ] = Math.max( reach[ n % 2 ? 1 : 0 ], ends );
					middle[ n % 2 ? 0 : 1 ] = Math.min( middle[ n % 2 ? 0 : 1 ], line - CORNER_REACH - 0.01 );

				} );
				values[ PER_PIT * i ].set( - east, north, ( reach[ 0 ] ** 2 + reach[ 1 ] ** 2 ) * 1.01 + 1, rim );
				values[ PER_PIT * i + 1 ].set( ...turn, middle[ 0 ], middle[ 1 ] );

			}

			uniforms.twinShoreCount.value = count;

		},
	};

}
