import { BufferAttribute, BufferGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { waterTime } from './water.js';
import { SIGHTS } from './wonder-models.js';

// What stands in a wonder's country (wonders.js) besides the land: its waterfalls, drawn from the lines they fall
// from, and what people built there (wonder-models.js). All of it in place from the start, seen from anywhere.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const FLOW = /* glsl */`
float fHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float fNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( fHash( i ), fHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( fHash( i + vec2( 0.0, 1.0 ) ), fHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
`;

// Falling water. uv: metres along the lip, and how far down (0 to 1); fall ( how high it is, how thick, how far along of 1, 0 ).
function fallingWater() {

	const material = new MeshLambertMaterial( { color: 0xffffff, transparent: true, side: DoubleSide, depthWrite: false } );
	material.onBeforeCompile = shader => {

		shader.uniforms.waterTime = waterTime;
		shader.vertexShader = 'attribute vec3 fall;\nvarying vec2 vFlow;\nvarying vec3 vFall;\n' + shader.vertexShader.replace( '#include <begin_vertex>', '#include <begin_vertex>\n\tvFlow = uv;\n\tvFall = fall;' );
		shader.fragmentShader = `varying vec2 vFlow;\nvarying vec3 vFall;\nuniform float waterTime;\n${ FLOW }` + shader.fragmentShader.replace( '#include <color_fragment>', /* glsl */`
	{
		// (It gathers speed: where a drop is that left the lip some seconds ago goes by the square root.)
		float down = clamp( vFlow.y, 0.0, 1.0 ), metres = down * vFall.x, since = sqrt( max( metres, 0.0 ) / 4.9 ) + min( vFlow.y, 0.0 ) * 1.5, run = since - waterTime;
		float px = fwidth( vFlow.x );
		float wide = fNoise( vec2( vFlow.x / 11.0, run * 0.25 ) ), rope = fNoise( vec2( vFlow.x / 2.6 + wide * 1.5, run * 0.5 ) ), fine = fNoise( vec2( vFlow.x / 0.55, run * 0.9 ) ), thread = fNoise( vec2( vFlow.x / 1.1 + 31.0, run * 0.7 ) );
		rope = mix( rope, 0.5, smoothstep( 1.0, 3.6, px ) ); thread = mix( thread, 0.5, smoothstep( 0.4, 1.4, px ) ); fine = mix( fine, 0.5, smoothstep( 0.2, 0.8, px ) );
		// Green glass where it goes over, thickest in the middle of a wide one; white from there down.
		float middle = smoothstep( 0.2, 0.42, vFall.z ) * smoothstep( 0.8, 0.55, vFall.z ), turns = mix( 0.10, 0.34, middle * step( 0.95, vFall.y ) );
		float white = smoothstep( 0.0, turns, down + ( rope - 0.5 ) * 0.16 + ( wide - 0.5 ) * 0.14 );
		vec3 glass = mix( vec3( 0.07, 0.36, 0.33 ), vec3( 0.42, 0.72, 0.68 ), 0.2 + 0.8 * rope );
		vec3 foam = mix( vec3( 0.42, 0.56, 0.60 ), vec3( 0.86, 0.90, 0.91 ), clamp( 0.05 + 0.75 * rope + 0.9 * ( thread - 0.5 ) + 0.5 * ( fine - 0.5 ) + 0.5 * ( wide - 0.5 ) + down * 0.3, 0.0, 1.0 ) );
		diffuseColor.rgb = mix( glass, foam, max( white, 0.75 - vFall.y ) );
		// Thin falls break up into veils on the way down; the edges of any are ragged.
		float whole = smoothstep( 0.25, 0.75, vFall.y ), body = 0.35 + 0.9 * rope * ( 0.5 + 0.7 * wide ) + 0.35 * fine - down * 0.25;
		float edge = smoothstep( 0.0, mix( 0.32, 0.03, whole ), min( vFall.z, 1.0 - vFall.z ) + ( rope - 0.5 ) * 0.06 );
		diffuseColor.a = clamp( mix( body, 1.0, whole ), 0.0, 1.0 ) * edge * smoothstep( - 1.0, - 0.72, vFlow.y );
		if ( vFlow.y > 1.0 ) {
			float off = vFlow.y - 1.0;
			vec2 spot = vec2( vFlow.x / 7.0, off * 6.0 - waterTime * 0.12 );
			float lace = 0.6 * fNoise( spot + fNoise( spot * 2.0 ) ) + 0.4 * fNoise( spot * 3.7 );
			diffuseColor.rgb = vec3( 0.74, 0.82, 0.82 );
			diffuseColor.a = edge * smoothstep( off * 0.9 - 0.12, off * 0.9 + 0.22, lace ) * ( 1.0 - off ) * 0.95;
		} else if ( whole < 0.5 ) diffuseColor.a *= smoothstep( 1.0, 0.8, down );
	}` ).replace( '#include <normal_fragment_begin>', 'float faceDirection = 1.0;\n	vec3 normal = normalize( vNormal );\n	vec3 nonPerturbedNormal = normal;' );

	};
	material.customProgramCacheKey = () => 'wonder-falls';
	return material;

}

// What rises off the foot of a fall: soft puffs, each drifting up and thinning out over and over.
function mist() {

	const material = new MeshLambertMaterial( { color: 0xffffff, transparent: true, depthWrite: false, side: DoubleSide } );
	material.onBeforeCompile = shader => {

		shader.uniforms.waterTime = waterTime;
		shader.vertexShader = 'attribute vec3 puffAt;\nattribute vec4 puff;\nuniform float waterTime;\nvarying vec3 vPuff;\n' + shader.vertexShader
			.replace( '#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );' )
			.replace( '#include <begin_vertex>', /* glsl */`
	// (puff: how high it gets, how big, how long it takes, when it starts.)
	float life = fract( waterTime / puff.z + puff.w );
	vec3 middle = puffAt + vec3( sin( puff.w * 40.0 ) * 0.3 + 0.35, 1.0 - pow( 1.0 - life, 1.7 ), cos( puff.w * 57.0 ) * 0.3 ) * vec3( puff.x * life * 0.5, puff.x, puff.x * life * 0.5 );
	float big = puff.y * ( 0.45 + 0.9 * life );
	vec3 across = normalize( vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ) ), upward = normalize( vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] ) );
	vec3 transformed = middle + ( across * position.x + upward * position.y ) * big;
	vPuff = vec3( position.xy, smoothstep( 0.0, 0.15, life ) * ( 1.0 - life ) * smoothstep( 6.0, 40.0, distance( cameraPosition, middle ) ) );` );
		shader.fragmentShader = `varying vec3 vPuff;\n${ FLOW }` + shader.fragmentShader.replace( '#include <color_fragment>', /* glsl */`
	float round_ = 1.0 - dot( vPuff.xy, vPuff.xy );
	if ( round_ <= 0.0 ) discard;
	diffuseColor.a = round_ * round_ * vPuff.z * 0.15;` );

	};
	material.customProgramCacheKey = () => 'wonder-mist';
	return material;

}

const between = ( line, step ) => {

	const out = [];
	for ( let i = 0; i + 1 < line.length; i ++ ) {

		const [ a, b ] = [ line[ i ], line[ i + 1 ] ], n = Math.max( 1, Math.round( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / step ) );
		for ( let k = 0; k < n; k ++ ) out.push( [ 0, 1 ].map( j => a[ j ] + ( b[ j ] - a[ j ] ) * k / n ) );

	}
	out.push( line[ line.length - 1 ].slice( 0, 2 ) );
	// (Its corners eased.)
	return out.map( ( p, i ) => i && i < out.length - 1 ? p.map( ( v, j ) => ( out[ i - 1 ][ j ] + 2 * v + out[ i + 1 ][ j ] ) / 4 ) : p );

};

/**
 * @param wonder wonders.js's; offset its offsetOf; heightAt( east, north ) the land's height, by the wonder's own metres
 * data: its file's (<id>.json: the outlines its models are made from)
 * @returns { group, solid }: all of it, and what of it can be run into
 */
export function buildSights( wonder, { offset, heightAt, data = {} } ) {

	const group = new Group(), solid = new Group();
	group.name = 'sights';
	const at = ( e, n, y ) => new Vector3( offset.east - e * offset.wide, y, n - offset.north );
	const falls = { position: [], normal: [], uv: [], fall: [], index: [] }, puffs = [];
	for ( const f of data.falls ?? [] ) {

		// (Down a wall, along the way the water takes: `path`, [ m east, north, up ], wider the further it's come.)
		if ( f.path ) {

			const ways = f.path, first = falls.position.length / 3, [ a, b ] = [ ways[ 0 ], ways[ ways.length - 1 ] ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), ox = ( b[ 0 ] - a[ 0 ] ) / l, oy = ( b[ 1 ] - a[ 1 ] ) / l, tall = a[ 2 ] - b[ 2 ];
			ways.forEach( ( [ e, n, y ], r ) => {

				const down = Math.min( 1, Math.max( 0, ( a[ 2 ] - y ) / tall ) ), wide = f.wide * ( 0.7 + 1.1 * down );
				for ( let k = 0; k <= 4; k ++ ) {

					const side = ( k / 4 - 0.5 ) * wide, bow = 2 * ( 1 - ( k / 2 - 1 ) ** 2 );
					falls.position.push( ...at( e + oy * side + ox * bow, n - ox * side + oy * bow, y ) );
					falls.normal.push( - ox * 0.25, 0.95, oy * 0.25 );
					falls.uv.push( side + f.wide * 5, down );
					falls.fall.push( tall, f.thick, k / 4 );
					if ( r && k ) { const q = first + r * 5 + k; falls.index.push( q - 6, q - 5, q - 1, q - 1, q - 5, q ); }

				}

			} );
			for ( let k = 0; k < 7 * ( f.mist ?? 1 ) * ( TOUCH ? 0.5 : 1 ); k ++ ) puffs.push( [ at( b[ 0 ] + ox * Math.random() * 20 + ( Math.random() - 0.5 ) * f.wide, b[ 1 ] + oy * Math.random() * 20 + ( Math.random() - 0.5 ) * f.wide, b[ 2 ] - 3 ), Math.min( 110, tall * ( 0.2 + Math.random() * ( f.plume ?? 0.4 ) ) ), 6 + Math.random() * Math.min( 26, tall * 0.1 ), 7 + Math.random() * 8, Math.random() ] );
			continue;

		}


		const line = between( f.lip, f.step ?? 6 ), ROWS = f.rows ?? 10, back = f.back ?? 0, pool = f.pool ?? 0, ALL = ROWS + ( back ? 3 : 0 ) + ( pool ? 4 : 0 ), first = falls.position.length / 3;
		// (How high the river comes to the lip, no dip in it from a rock beside it.)
		const side = i => { const a = line[ Math.max( 0, i - 1 ) ], b = line[ Math.min( line.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ - ( b[ 1 ] - a[ 1 ] ) / l, ( b[ 0 ] - a[ 0 ] ) / l ]; };
		const tops = line.map( ( p, i ) => { const [ x, y ] = side( i ); return Math.max( ...[ 0, 8, 16 ].map( more => heightAt( p[ 0 ] - x * ( back + 4 + more ), p[ 1 ] - y * ( back + 4 + more ) ) ) ); } );
		const usual = i => tops.slice( Math.max( 0, i - 5 ), i + 6 ).sort( ( a, b ) => a - b )[ Math.min( tops.length, i + 6, tops.length - Math.max( 0, i - 5 ), 11 ) >> 1 ];
		let along = 0;
		line.forEach( ( p, i ) => {

			const a = line[ Math.max( 0, i - 1 ) ], b = line[ Math.min( line.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
			// (Out over the drop: to the left of the line, the way it's drawn.)
			const ox = - ( b[ 1 ] - a[ 1 ] ) / l, oy = ( b[ 0 ] - a[ 0 ] ) / l, out = f.out ?? 16;
			if ( i ) along += Math.hypot( p[ 0 ] - line[ i - 1 ][ 0 ], p[ 1 ] - line[ i - 1 ][ 1 ] );
			const top = f.top ?? usual( i ) + 0.5, foot = f.foot ?? Math.max( 0, heightAt( p[ 0 ] + ox * ( out + 6 ), p[ 1 ] + oy * ( out + 6 ) ) ) - 1;
			// (Over the last of the river first, down, then out over the pool as foam: `down` below 0, 0 to 1, and to 2.)
			for ( let row = 0; row <= ALL; row ++ ) {

				const r = row - ( back ? 3 : 0 ), t = Math.min( 1, Math.max( 0, r / ROWS ) ), down = t * t * 0.4 + t * 0.6, far = r > ROWS ? ( r - ROWS ) / 4 : 0;
				const o = r < 0 ? ( f.from ?? 2 ) + r / 3 * ( back + ( f.from ?? 2 ) ) : ( f.from ?? 2 ) + out * Math.sqrt( down ) + far * pool;
				// (Its edge rounds over.)
				const y = r < 0 ? top : top + ( foot - top ) * down;
				falls.position.push( ...at( p[ 0 ] + ox * o, p[ 1 ] + oy * o, far ? Math.max( foot + 1.35, heightAt( p[ 0 ] + ox * o, p[ 1 ] + oy * o ) + 0.5 ) : y ) );
				falls.normal.push( - ox * 0.25, 0.95, oy * 0.25 );
				falls.uv.push( along, r < 0 ? r / 3 : down + far );
				falls.fall.push( top - foot, f.thick ?? 1, i / ( line.length - 1 ) );
				if ( i && row ) { const k = first + i * ( ALL + 1 ) + row, j = k - ALL - 1; falls.index.push( j - 1, k - 1, j, k - 1, k, j ); }

			}
			// (A long lip's plume rises from its middle.)
			const mid = Math.max( 0, 1 - Math.abs( i / ( line.length - 1 ) - 0.42 ) * 2.6 ), long = along > 300 || line.length > 60, each = ( f.mist ?? 1 ) * ( TOUCH ? 0.2 : 0.4 ) * ( long ? 0.25 + 0.9 * mid : 1 );
			for ( let k = 0; k < each * 3; k ++ ) if ( Math.random() < each * 3 - k ) {

				const o = out + 4 + Math.random() * 26 * Math.min( 1, ( top - foot ) / 50 ), side = ( Math.random() - 0.5 ) * 10, tall = top - foot;
				puffs.push( [ at( p[ 0 ] + ox * o + oy * side, p[ 1 ] + oy * o - ox * side, foot - 1 ), Math.min( 120, tall * ( 0.3 + Math.random() * ( f.plume ?? 0.7 ) * ( long ? 0.3 + 0.7 * mid : 1 ) ) ), Math.min( 48, 6 + tall * ( 0.12 + Math.random() * 0.22 * ( 1 + ( f.plume ?? 0.7 ) ) ) ), 6 + Math.random() * 9, Math.random() ] );

			}

		} );

	}
	if ( falls.index.length ) {

		const geometry = new BufferGeometry();
		for ( const [ name, size ] of [ [ 'position', 3 ], [ 'normal', 3 ], [ 'uv', 2 ], [ 'fall', 3 ] ] ) geometry.setAttribute( name, new BufferAttribute( new Float32Array( falls[ name ] ), size ) );
		geometry.setIndex( falls.index );
		const mesh = Object.assign( new Mesh( geometry, fallingWater() ), { name: 'falls', renderOrder: 3 } );
		group.add( mesh );

	}
	if ( puffs.length ) {

		const geometry = new InstancedBufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( [ - 1, - 1, 0, 1, - 1, 0, 1, 1, 0, - 1, 1, 0 ] ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( [ 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0 ] ), 3 ) );
		geometry.setIndex( [ 0, 1, 2, 0, 2, 3 ] );
		geometry.setAttribute( 'puffAt', new InstancedBufferAttribute( new Float32Array( puffs.flatMap( p => [ ...p[ 0 ] ] ) ), 3 ) );
		geometry.setAttribute( 'puff', new InstancedBufferAttribute( new Float32Array( puffs.flatMap( p => p.slice( 1 ) ) ), 4 ) );
		geometry.instanceCount = puffs.length;
		const mesh = Object.assign( new Mesh( geometry, mist() ), { name: 'mist', renderOrder: 4, frustumCulled: false } );
		group.add( mesh );

	}
	SIGHTS[ wonder.id ]?.( { group, solid, at, heightAt, data } );
	group.add( solid );
	group.traverse( o => { if ( o.isMesh && ( o.name === 'falls' || o.name === 'mist' ) ) o.raycast = () => {}; } );
	return { group, solid };

}
