import { BufferAttribute, BufferGeometry, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshLambertMaterial, Sphere, Vector3 } from 'three';
import { heightIn } from './wonders.js';

// The woods of a wonder's country past the planted trees (props.js's stop at 1.3 km): each a plain cone or dome, where its
// picture from above is dark and green and the ground's not a cliff. Computers only.
const PLANTED = 1250;

// ( up from 0 to 1, out from 0 to 1 )
const SHAPES = {
	fir: { sides: 5, rings: [ [ 0.06, 1 ], [ 0.45, 0.62 ], [ 1, 0 ] ] },
	round: { sides: 6, rings: [ [ 0.1, 0.55 ], [ 0.5, 1 ], [ 0.86, 0.62 ], [ 1, 0 ] ] },
};

function shapeOf( { sides, rings } ) {

	const position = [], normal = [], index = [];
	rings.forEach( ( [ y, r ], k ) => {

		for ( let i = 0; i < sides; i ++ ) {

			const a = ( i + ( k % 2 ) * 0.5 ) / sides * Math.PI * 2;
			position.push( Math.sin( a ) * r, y, Math.cos( a ) * r );
			const up = 0.35 + 0.5 * y;
			normal.push( Math.sin( a ) * ( 1 - up ), up, Math.cos( a ) * ( 1 - up ) );
			if ( k ) { const p = ( k - 1 ) * sides, q = k * sides, j = ( i + 1 ) % sides; index.push( p + i, p + j, q + i ); if ( r ) index.push( p + j, q + j, q + i ); }

		}

	} );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	geometry.setIndex( index );
	return geometry;

}

// Its picture from above, read back: red, green, blue and how dry it is (wonder-ground.js), 0 to 1, at a spot.
function seenFrom( image, half ) {

	const side = 1024, canvas = new OffscreenCanvas( side, side ), ctx = canvas.getContext( '2d', { willReadFrequently: true } );
	ctx.drawImage( image, 0, 0, side, side );
	const { data } = ctx.getImageData( 0, 0, side, side );
	return ( e, n ) => { const i = 4 * ( Math.min( side - 1, Math.max( 0, Math.floor( ( half - n ) / half / 2 * side ) ) ) * side + Math.min( side - 1, Math.max( 0, Math.floor( ( e + half ) / half / 2 * side ) ) ) ); return [ data[ i ] / 255, data[ i + 1 ] / 255, data[ i + 2 ] / 255, data[ i + 3 ] / 255 ]; };

}

/**
 * @param wonder wonders.js's, with `woods`: { shape, many, tall: [ from, to ], wide, reach (m from its middle), below (m over its level), colour }
 * land: wonder-land.js's loadWonder(); offset its offsetOf; aside: the finer squares standing over the land (buildWonder's)
 */
export function buildWoods( wonder, { near, nearPicture }, { offset, aside } ) {

	const { woods } = wonder, group = new Group();
	group.name = 'woods';
	const seen = seenFrom( nearPicture.image ?? nearPicture, near.half );
	const PARTS = 10, reach = Math.min( woods.reach, near.half - 60 ), parts = Array.from( { length: PARTS * PARTS }, () => ( { spot: [], tone: [] } ) ), base = new Color( woods.colour );
	let left = woods.many, seed = 7;
	const random = () => { seed = ( seed * 16807 ) % 2147483647; return seed / 2147483647; };
	for ( let tries = woods.many * 14; tries > 0 && left > 0; tries -- ) {

		const e = ( random() * 2 - 1 ) * reach, n = ( random() * 2 - 1 ) * reach, pick = random(), h = heightIn( near, e, n );
		if ( h < 1.5 || h > woods.below - pick * 160 ) continue;
		const [ r, g, b, dry ] = seen( e, n ), light = r * 0.3 + g * 0.59 + b * 0.11;
		if ( dry < 0.9 || light > 0.2 + pick * 0.16 || g < r * 0.92 || b > g * 1.02 ) continue;
		if ( Math.hypot( heightIn( near, e + 14, n ) - heightIn( near, e - 14, n ), heightIn( near, e, n + 14 ) - heightIn( near, e, n - 14 ) ) / 28 > 0.75 + pick * 0.35 ) continue;
		const part = parts[ Math.floor( ( e / reach + 1 ) / 2 * PARTS * 0.9999 ) + PARTS * Math.floor( ( n / reach + 1 ) / 2 * PARTS * 0.9999 ) ];
		const tall = woods.tall[ 0 ] + ( woods.tall[ 1 ] - woods.tall[ 0 ] ) * random(), tone = 0.72 + 0.5 * random();
		part.spot.push( offset.east - e * offset.wide, h - 1, n - offset.north, tall );
		part.tone.push( base.r * tone * ( 0.9 + 0.25 * random() ), base.g * tone, base.b * tone, woods.wide * ( 0.8 + 0.5 * random() ) );
		left --;

	}
	const shape = shapeOf( SHAPES[ woods.shape ] );
	const material = new MeshLambertMaterial( { color: 0xffffff } );
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { asideCount: aside.count, asideAt: aside.at } );
		shader.vertexShader = `attribute vec4 spot;\nattribute vec4 tone;\nvarying vec3 vTone;\nuniform int asideCount;\nuniform highp vec3 asideAt[ ${ aside.at.value.length } ];\n` + shader.vertexShader.replace( '#include <begin_vertex>', /* glsl */`
	float turn = fract( spot.x * 0.37 + spot.z * 0.11 ) * 6.28, away = distance( spot.xz, cameraPosition.xz ), size = smoothstep( 120.0, 400.0, away );
	// (Gone where the planted ones stand.)
	if ( away < ${ ( PLANTED + 100 ).toFixed( 1 ) } ) for ( int i = 0; i < asideCount; i ++ ) {
		vec2 from = abs( spot.xz - asideAt[ i ].xy );
		if ( asideAt[ i ].z > max( from.x, from.y ) ) size = smoothstep( ${ ( PLANTED - 100 ).toFixed( 1 ) }, ${ ( PLANTED + 100 ).toFixed( 1 ) }, away );
	}
	vec3 transformed = spot.xyz + vec3( ( position.x * cos( turn ) + position.z * sin( turn ) ) * tone.w, position.y * spot.w, ( position.z * cos( turn ) - position.x * sin( turn ) ) * tone.w ) * size;
	vTone = tone.rgb * ( 0.55 + 0.6 * position.y );` );
		shader.fragmentShader = 'varying vec3 vTone;\n' + shader.fragmentShader.replace( '#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= vTone;' );

	};
	material.customProgramCacheKey = () => 'wonder-woods';
	for ( const { spot, tone } of parts ) {

		if ( ! spot.length ) continue;
		const geometry = new InstancedBufferGeometry();
		for ( const name of [ 'position', 'normal' ] ) geometry.setAttribute( name, shape.getAttribute( name ) );
		geometry.setIndex( shape.index );
		geometry.setAttribute( 'spot', new InstancedBufferAttribute( new Float32Array( spot ), 4 ) );
		geometry.setAttribute( 'tone', new InstancedBufferAttribute( new Float32Array( tone ), 4 ) );
		geometry.instanceCount = spot.length / 4;
		const low = new Vector3( Infinity, Infinity, Infinity ), high = low.clone().negate(), p = new Vector3();
		for ( let i = 0; i < spot.length; i += 4 ) { p.fromArray( spot, i ); low.min( p ); high.max( p ); }
		geometry.boundingSphere = new Sphere( low.clone().add( high ).multiplyScalar( 0.5 ), low.distanceTo( high ) / 2 + woods.tall[ 1 ] );
		const mesh = Object.assign( new Mesh( geometry, material ), { name: 'woods' } );
		mesh.raycast = () => {};
		group.add( mesh );

	}
	return group;

}
