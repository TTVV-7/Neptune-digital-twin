import { BufferAttribute, BufferGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, MeshLambertMaterial, MeshStandardMaterial } from 'three';
import { Copies } from './district.js';
import { waterPicture, waterTime } from './water.js';

// Streams: the running water the map has as lines (scripts/make-streams.py), each a ribbon of
// water over the ground that flows the way the line runs, on a bed of gravel a little wider, with
// rocks along its banks and a few standing in it. Left out where it's under a street (a culvert),
// a building, or already the sea or a lake. None of it is solid.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const SEEN = TOUCH ? 260 : 520;
const STEP = 3;
const ROCKS = [ 0x8c8b86, 0x77767a, 0x9a968c, 0x6b6c6e, 0x84807a, 0x5f6a5c ];
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// The water: darker in the middle, streaks of foam running down it, more of them by the banks.
function flowing( material ) {

	material.onBeforeCompile = shader => {

		shader.uniforms.waterTime = waterTime;
		shader.uniforms.waterSurface = waterPicture();
		shader.vertexShader = 'varying vec2 vFlow;\n' + shader.vertexShader.replace( '#include <uv_vertex>', '#include <uv_vertex>\n\tvFlow = uv;' );
		shader.fragmentShader = /* glsl */`varying vec2 vFlow;
uniform float waterTime;
uniform sampler2D waterSurface;
float flowHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float flowNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( flowHash( i ), flowHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( flowHash( i + vec2( 0.0, 1.0 ) ), flowHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
` + shader.fragmentShader.replace( '#include <color_fragment>', /* glsl */`#include <color_fragment>
			{
				// (vFlow: x across it, 0 to 1; y metres along it.)
				float along = vFlow.y - waterTime * 1.7;
				float edge = abs( vFlow.x - 0.5 ) * 2.0;
				float streak = flowNoise( vec2( vFlow.x * 7.0, along * 0.55 ) ) * 0.6 + flowNoise( vec2( vFlow.x * 19.0, along * 1.6 ) ) * 0.4;
				diffuseColor.rgb *= 0.8 + 0.3 * flowNoise( vec2( vFlow.x * 3.0, along * 0.2 ) ) - edge * 0.12;
				float foam = smoothstep( 0.7 - edge * 0.16, 0.84, streak );
				diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.93, 0.96, 0.97 ), foam * 0.65 );
				diffuseColor.a = mix( diffuseColor.a, 1.0, foam ) * smoothstep( 1.0, 0.86, edge );
			}` )
			// (Ripples in its shine, going the way it flows: the sky broken up in it.)
			.replace( '#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
			{
				vec2 p = vec2( vFlow.x * 3.0, vFlow.y - waterTime * 1.5 );
				vec2 slope = texture2D( waterSurface, p / 2.3 ).rg + texture2D( waterSurface, p.yx / 5.1 + 0.3 ).gr - 1.0;
				normal = normalize( normal + ( viewMatrix * vec4( slope.x, 0.0, slope.y, 0.0 ) ).xyz * 0.55 );
			}` );

	};

	material.customProgramCacheKey = () => 'city-stream2';
	return material;

}

/**
 * @param streams make-streams.py's list: [ line (tenths of a metre), width ]
 * @param at the ground's height at (east, north)
 * @param built district.js's buildingTest; roadsNear build.js's roadGrid; kindAt the ground's kind
 */
// Whether (east, north) is in a stream or on its bank, for what shouldn't be planted or stood there.
export function streamTest( streams ) {

	const grid = new Set();
	for ( const [ flat, width ] of streams ?? [] ) for ( let i = 0; i + 3 < flat.length; i += 2 ) {

		const ax = flat[ i ] / 10, ay = flat[ i + 1 ] / 10, bx = flat[ i + 2 ] / 10, by = flat[ i + 3 ] / 10, d = Math.hypot( bx - ax, by - ay ), reach = Math.ceil( ( width / 2 + 2.5 ) / 4 );
		for ( let s = 0; s <= d; s += 2 ) {

			const cx = Math.floor( ( ax + ( bx - ax ) * s / ( d || 1 ) ) / 4 ), cy = Math.floor( ( ay + ( by - ay ) * s / ( d || 1 ) ) / 4 );
			for ( let x = - reach; x <= reach; x ++ ) for ( let y = - reach; y <= reach; y ++ ) grid.add( ( cx + x ) * 100003 + cy + y );

		}

	}

	return ( e, n ) => grid.has( Math.floor( e / 4 ) * 100003 + Math.floor( n / 4 ) );

}

export function buildStreams( streams, at, { built = () => false, roadsNear = () => false, kindAt = () => 'land', skip = null } = {} ) {

	const group = new Group();
	group.name = 'streams';
	const count = { streams: 0, metres: 0, rocks: 0 }, spots = [];
	const water = { position: [], uv: [] }, bed = { position: [], color: [] };
	const rockGeometry = new IcosahedronGeometry( 1, 0 );
	rockGeometry.setAttribute( 'color', new BufferAttribute( new Float32Array( rockGeometry.attributes.position.count * 3 ).fill( 1 ), 3 ) );
	const rocks = new Copies( rockGeometry, new MeshLambertMaterial( { vertexColors: true, flatShading: true } ), 120 );
	const rock = ( e, n, r, seed, sink = 0.35 ) => {

		if ( built( e, n ) || roadsNear( e, n, 0.2 ) ) return;
		rocks.add( e, at( e, n ) - r * sink, n, hash( seed, 1 ) * 6.28, ( hash( seed, 2 ) - 0.5 ) * 0.6, r * ( 0.8 + hash( seed, 3 ) * 0.6 ), r * ( 0.45 + hash( seed, 4 ) * 0.4 ), r * ( 0.8 + hash( seed, 5 ) * 0.5 ), ROCKS[ Math.floor( hash( seed, 6 ) * ROCKS.length ) ] );
		count.rocks ++;

	};

	for ( const [ index, [ flat, width0 ] ] of ( streams ?? [] ).entries() ) {

		// Its line every STEP m, with how far along each point is.
		const line = [];
		let run = 0;
		for ( let i = 0; i + 3 < flat.length; i += 2 ) {

			const ax = flat[ i ] / 10, ay = flat[ i + 1 ] / 10, bx = flat[ i + 2 ] / 10, by = flat[ i + 3 ] / 10, d = Math.hypot( bx - ax, by - ay );
			if ( d < 0.05 ) continue;
			const steps = Math.max( 1, Math.round( d / STEP ) );
			for ( let s = 0; s < steps + ( i + 4 >= flat.length ? 1 : 0 ); s ++ ) line.push( [ ax + ( bx - ax ) * s / steps, ay + ( by - ay ) * s / steps, run + d * s / steps, ( bx - ax ) / d, ( by - ay ) / d ] );
			run += d;

		}

		if ( line.length < 2 ) continue;
		let drawn = 0, last = null;
		for ( const [ k, [ e, n, along, ux, uy ] ] of line.entries() ) {

			const kind = kindAt( e, n );
			const ok = ! skip?.( e, n ) && kind !== 'sea' && kind !== 'lake' && ! built( e, n ) && ! roadsNear( e, n, 0.3 ) && at( e, n ) > 1.3;
			if ( ! ok ) {

				last = null;
				continue;

			}

			// (Wider and narrower as it goes.)
			const width = width0 * ( 0.8 + hash( index, Math.floor( along / 14 ) ) * 0.5 ), half = width / 2;
			const ox = uy, oy = - ux;
			const le = e + ox * half, ln = n + oy * half, re = e - ox * half, rn = n - oy * half;
			// Level from bank to bank, on the higher of them, so it's never under the ground.
			const y = Math.max( at( e, n ), at( le, ln ), at( re, rn ) ) + 0.1;
			const here = { le, ln, re, rn, y, along, be: [ e + ox * ( half + 0.9 ), n + oy * ( half + 0.9 ), e - ox * ( half + 0.9 ), n - oy * ( half + 0.9 ) ] };
			if ( last ) {

				water.position.push( - last.le, last.y, last.ln, - last.re, last.y, last.rn, - re, y, rn, - last.le, last.y, last.ln, - re, y, rn, - le, y, ln );
				water.uv.push( 0, last.along, 1, last.along, 1, along, 0, last.along, 1, along, 0, along );
				const a = last.be, b = here.be, tone = 0.2 + hash( index, k ) * 0.05;
				bed.position.push( - a[ 0 ], last.y - 0.05, a[ 1 ], - a[ 2 ], last.y - 0.05, a[ 3 ], - b[ 2 ], y - 0.05, b[ 3 ], - a[ 0 ], last.y - 0.05, a[ 1 ], - b[ 2 ], y - 0.05, b[ 3 ], - b[ 0 ], y - 0.05, b[ 1 ] );
				for ( let v = 0; v < 6; v ++ ) bed.color.push( tone, tone * 0.93, tone * 0.8 );
				drawn += STEP;

			}

			last = here;
			// Rocks: along both banks, the odd boulder, and a few in the water.
			const seed = index * 977 + k * 13;
			for ( const side of [ 1, - 1 ] ) {

				if ( hash( seed, side + 7 ) < 0.62 ) rock( e + ox * side * ( half + 0.1 + hash( seed, side + 9 ) * 0.9 ) + ux * ( hash( seed, side + 11 ) - 0.5 ) * 2.4, n + oy * side * ( half + 0.1 + hash( seed, side + 9 ) * 0.9 ) + uy * ( hash( seed, side + 11 ) - 0.5 ) * 2.4, 0.28 + hash( seed, side + 13 ) ** 2 * ( 0.7 + width0 * 0.12 ), seed + side );
				if ( hash( seed, side + 15 ) < 0.07 ) rock( e + ox * side * ( half + 1.2 ), n + oy * side * ( half + 1.2 ), 1 + hash( seed, side + 17 ) * 0.9, seed + side * 3 );

			}

			if ( hash( seed, 21 ) < 0.2 ) rock( e + ox * ( hash( seed, 22 ) - 0.5 ) * width * 0.7, n + oy * ( hash( seed, 22 ) - 0.5 ) * width * 0.7, 0.2 + hash( seed, 23 ) * 0.35, seed + 5, 0.1 );

		}

		if ( drawn > 0 ) {

			count.streams ++;
			count.metres += drawn;
			const mid = line[ Math.floor( line.length / 2 ) ];
			if ( drawn > 40 ) spots.push( [ mid[ 0 ], mid[ 1 ], Math.atan2( mid[ 3 ], mid[ 4 ] ), width0 ] );

		}

	}

	const mesh = ( data, material, name, order ) => {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( data.position ), 3 ) );
		if ( data.uv ) geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( data.uv ), 2 ) );
		if ( data.color ) geometry.setAttribute( 'color', new BufferAttribute( new Float32Array( data.color ), 3 ) );
		geometry.computeVertexNormals();
		const made = new Mesh( geometry, material );
		made.name = name;
		made.receiveShadow = true;
		made.renderOrder = order;
		group.add( made );

	};

	if ( bed.position.length ) mesh( bed, new MeshLambertMaterial( { vertexColors: true, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 1, polygonOffsetUnits: - 1 } ), 'stream-beds', 0 );
	// (A map so the material carries uv's: a white pixel would do, the shader does the rest.)
	if ( water.position.length ) mesh( water, flowing( new MeshStandardMaterial( { color: 0x2c5a62, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.88, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2, defines: { USE_UV: '' } } ) ), 'stream-water', 1 );
	const cells = [];
	rocks.build( group, cells, ! TOUCH, SEEN );
	group.updateMatrixWorld = () => {};
	group.isStill = true;
	return {
		group, count, spots,
		update( camera ) {

			for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half;

		},
	};

}
