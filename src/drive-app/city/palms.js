import { BufferAttribute, BufferGeometry, Color, DoubleSide, MeshStandardMaterial } from 'three';

// A fan palm for the regions that have them (looks.js), made here: a thin ringed trunk with a
// slight lean, a crown of drooping fronds and a skirt of dead ones under it. 14 m tall at scale 1,
// its foot at the origin, y up; about 260 triangles, or 70 as the plain one seen far off.
export const PALM_HEIGHT = 14;

export function palmParts( plain = false ) {

	const position = [], colour = [];
	const tint = new Color();
	const tri = ( a, b, c, hex, shade = 1 ) => {

		tint.set( hex ).multiplyScalar( shade );
		for ( const p of [ a, b, c ] ) { position.push( ...p ); colour.push( tint.r, tint.g, tint.b ); }

	};
	let seed = 5;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;

	// The trunk: rings every 1.4 m, leaning a little, a touch wider at the foot and under the crown.
	const H = PALM_HEIGHT - 1.6, SIDES = plain ? 3 : 6, RINGS = plain ? 2 : 9;
	const lean = h => [ 0.5 * Math.pow( h / H, 2 ), 0.2 * Math.sin( h / H * 2.4 ) ];
	const ring = i => {

		const h = H * i / RINGS, [ lx, lz ] = lean( h );
		const r = 0.21 + 0.12 * Math.pow( 1 - i / RINGS, 3 ) + ( i === RINGS ? 0.07 : 0 );
		return Array.from( { length: SIDES }, ( _, k ) => [ lx + Math.cos( k / SIDES * 6.283 ) * r, h, lz + Math.sin( k / SIDES * 6.283 ) * r ] );

	};
	for ( let i = 0; i < RINGS; i ++ ) {

		const a = ring( i ), b = ring( i + 1 );
		for ( let k = 0; k < SIDES; k ++ ) {

			const k1 = ( k + 1 ) % SIDES, shade = ( i % 2 ? 0.9 : 1.04 ) * ( 0.85 + 0.15 * Math.cos( k / SIDES * 6.283 ) );
			tri( a[ k ], b[ k ], b[ k1 ], 0x8a7860, shade ); tri( a[ k ], b[ k1 ], a[ k1 ], 0x8a7860, shade );

		}

	}

	// Fronds: a stalk out and over from the top, a fan of leaf along its end.
	const [ tx, tz ] = lean( H );
	const frond = ( turn, rise, reach, droop, hex, shade ) => {

		const c = Math.cos( turn ), s = Math.sin( turn ), STEPS = plain ? 2 : 4;
		const spine = [], wide = [];
		for ( let i = 0; i <= STEPS; i ++ ) {

			const t = i / STEPS, out = reach * t;
			spine.push( [ tx + c * out, H + 0.3 + rise * t * reach - droop * t * t * reach, tz + s * out ] );
			wide.push( i === 0 ? 0.06 : i === STEPS ? 0.12 : 0.28 + 0.55 * Math.sin( t * 3.0 ) );

		}
		for ( let i = 0; i < STEPS; i ++ ) {

			const [ a, b ] = [ spine[ i ], spine[ i + 1 ] ], [ wa, wb ] = [ wide[ i ], wide[ i + 1 ] ];
			const left = ( p, w ) => [ p[ 0 ] - s * w, p[ 1 ] - w * 0.25, p[ 2 ] + c * w ], right = ( p, w ) => [ p[ 0 ] + s * w, p[ 1 ] - w * 0.25, p[ 2 ] - c * w ];
			tri( left( a, wa ), a, b, hex, shade ); tri( left( a, wa ), b, left( b, wb ), hex, shade );
			tri( a, right( a, wa ), right( b, wb ), hex, shade * 0.86 ); tri( a, right( b, wb ), b, hex, shade * 0.86 );

		}

	};
	for ( let i = 0; i < ( plain ? 7 : 13 ); i ++ ) frond( i * 2.399 + random() * 0.3, 0.75 - ( i % 4 ) * 0.28, 2.3 + random() * 0.8, 0.55 + ( i % 4 ) * 0.12, i % 3 ? 0x4f8f3a : 0x5fa046, 0.85 + random() * 0.3 );
	for ( let i = 0; i < ( plain ? 0 : 6 ); i ++ ) frond( i * 1.047 + 0.4, - 0.5, 1.5 + random() * 0.5, 0.75, 0x9a8455, 0.8 + random() * 0.25 );

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( new Float32Array( colour ), 3 ) );
	geometry.computeVertexNormals();
	return [ { geometry, material: new MeshStandardMaterial( { vertexColors: true, roughness: 0.9, side: DoubleSide, flatShading: true } ) } ];

}
