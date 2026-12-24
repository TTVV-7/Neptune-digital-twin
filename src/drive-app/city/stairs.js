import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { Copies, Solid } from './district.js';
import { NIGHT } from './lighting.js';
import { glowing, painted } from './strung.js';
import { flightOf } from './stairs-plan.js';

// The stairs of stairs-plan.js: stone treads with a paler edge, landings, a low wall down each side with an iron rail
// on it, and lamps up the ones that are streets, lit after dark.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 120, TO = TOUCH ? 170 : 340;
// Its stone and its iron, by city: [ treads, their edges and the walls, rails ].
const STONE = {
	boroughs: [ 0x98928a, 0xaaa49b, 0x24282c ], nyc: [ 0x98928a, 0xaaa49b, 0x24282c ],
	paris: [ 0xb3ac9e, 0xc7c0b2, 0x26332c ], lisbon: [ 0xc2bbab, 0xd6d0c2, 0x2c2f31 ], rome: [ 0xc4b9a4, 0xd9cfbc, 0x2e2c29 ],
	hongkong: [ 0x9b9c99, 0xb4b5b1, 0x9aa1a5 ], sanfrancisco: [ 0xaeaaa1, 0xc0bcb3, 0x3a4044 ],
}, PLAIN = [ 0xa9a59c, 0xbcb8ae, 0x33383c ];

function pools() {

	const material = new MeshBasicMaterial( { vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } );
	material.onBeforeCompile = shader => { shader.uniforms.cityDark = NIGHT; shader.fragmentShader = 'uniform float cityDark;\n' + shader.fragmentShader.replace( '#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= cityDark;' ); };
	material.customProgramCacheKey = () => 'yuletide-wash';
	return material;

}

/**
 * @param city the place's ( stairs, region ); at the ground's height; material what stone's drawn with
 * @param group what they go in; squares streetlife.js's list of meshes to show when near
 * @returns { count: { stairs, treads }, solid (what a car stands on, for the colliders) }
 */
export function buildStairs( city, at, group, squares, { material, built = () => false, shadows = false } ) {

	if ( ! city.stairs?.length ) return {};
	const [ stone, edge, iron ] = STONE[ city.region ] ?? PLAIN, cells = new Map(), scene = ( [ e, n ], y ) => [ - e, y, n ];
	const lamps = new Copies( painted( new SphereGeometry( 0.17, 8, 6 ), 0xfff1d0 ), glowing( 0.35, 2.6 ), CELL );
	const ramp = [];
	let count = 0;
	for ( const flight of city.stairs ) {

		const { treads, sides, lamps: lit, half } = flightOf( flight, at, { built } );
		if ( ! treads.length ) continue;
		const [ e0, n0 ] = treads[ treads.length >> 1 ].a, key = `${ Math.floor( e0 / CELL ) },${ Math.floor( n0 / CELL ) }`;
		if ( ! cells.has( key ) ) cells.set( key, { solid: new Solid(), pool: { at: [], colour: [] } } );
		const { solid, pool } = cells.get( key ), off = ( [ e, n ], out, s ) => [ e + out[ 0 ] * s, n + out[ 1 ] * s ];
		count += treads.length;
		for ( const { a, b, out, y, from } of treads ) {

			const back = [ out[ 1 ], 0, out[ 0 ] ], nose = 0.05, long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), k = Math.min( 0.9, nose / long ), lip = [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k ];
			// (Its top, the paler edge of it, and its riser, which looks down the hill.)
			solid.quad( scene( off( lip, out, - half ), y ), scene( off( b, out, - half ), y ), scene( off( b, out, half ), y ), scene( off( lip, out, half ), y ), [ 0, 1, 0 ], stone );
			solid.quad( scene( off( a, out, - half ), y ), scene( off( lip, out, - half ), y ), scene( off( lip, out, half ), y ), scene( off( a, out, half ), y ), [ 0, 1, 0 ], edge );
			// (Up the hill is ( -out.n, out.e ); the scene's x is west.)
			const down = from > y + 0.01 ? - 1 : 1;
			if ( Math.abs( from - y ) > 0.01 ) solid.quad( scene( off( a, out, - half ), from ), scene( off( a, out, half ), from ), scene( off( a, out, half ), y ), scene( off( a, out, - half ), y ), [ - back[ 0 ] * down, 0, - back[ 2 ] * down ], stone, 0.72 );

		}

		// The walls beside it, 26 cm of stone standing 14 cm over the steps, and the rails.
		const bar = ( a, b, ya, yb, out, s, h, r ) => {

			const A = off( a, out, s ), B = off( b, out, s ), left = [ - out[ 0 ], 0, out[ 1 ] ];
			solid.quad( scene( off( A, out, r ), ya + h - r ), scene( off( B, out, r ), yb + h - r ), scene( off( B, out, r ), yb + h + r ), scene( off( A, out, r ), ya + h + r ), left, iron );
			solid.quad( scene( off( A, out, - r ), ya + h - r ), scene( off( B, out, - r ), yb + h - r ), scene( off( B, out, - r ), yb + h + r ), scene( off( A, out, - r ), ya + h + r ), left.map( v => - v ), iron );
			solid.quad( scene( off( A, out, - r ), ya + h + r ), scene( off( B, out, - r ), yb + h + r ), scene( off( B, out, r ), yb + h + r ), scene( off( A, out, r ), ya + h + r ), [ 0, 1, 0 ], iron, 1.15 );

		};
		for ( const { a, b, ya, yb, out } of sides ) {

			// (What a car's wheels go up: the slope of it, not each step.)
			ramp.push( ...[ [ a, ya, - 1 ], [ b, yb, - 1 ], [ b, yb, 1 ], [ a, ya, - 1 ], [ b, yb, 1 ], [ a, ya, 1 ] ].flatMap( ( [ q, y, s ] ) => scene( off( q, out, half * s ), y - 0.04 ) ) );
			for ( const s of [ - 1, 1 ] ) {

				const inner = half * s, outer = ( half + 0.26 ) * s, face = [ - out[ 0 ] * s, 0, out[ 1 ] * s ], low = Math.min( ...[ a, b ].map( q => at( ...off( q, out, outer ) ) ) ) - 0.4;
				solid.quad( scene( off( a, out, outer ), Math.min( low, ya ) ), scene( off( b, out, outer ), Math.min( low, yb ) ), scene( off( b, out, outer ), yb + 0.14 ), scene( off( a, out, outer ), ya + 0.14 ), face, edge, 0.9 );
				solid.quad( scene( off( a, out, inner ), ya - 0.3 ), scene( off( b, out, inner ), yb - 0.3 ), scene( off( b, out, inner ), yb + 0.14 ), scene( off( a, out, inner ), ya + 0.14 ), face.map( v => - v ), edge, 0.86 );
				solid.quad( scene( off( a, out, inner ), ya + 0.14 ), scene( off( b, out, inner ), yb + 0.14 ), scene( off( b, out, outer ), yb + 0.14 ), scene( off( a, out, outer ), ya + 0.14 ), [ 0, 1, 0 ], edge );
				bar( a, b, ya, yb, out, ( half + 0.13 ) * s, 1.02, 0.028 );
				if ( ! TOUCH ) bar( a, b, ya, yb, out, ( half + 0.13 ) * s, 0.62, 0.018 );
				const post = off( a, out, ( half + 0.13 ) * s );
				solid.box( post[ 0 ], post[ 1 ], ya + 0.1, ya + 1.04, { x: - out[ 1 ], y: out[ 0 ] }, 0.025, 0.025, iron );

			}

		}

		for ( const { e, n, y, side, out } of lit ) {

			const dir = { x: 1, y: 0 };
			solid.box( e, n, y - 0.3, y + 0.55, dir, 0.11, 0.11, iron );
			solid.box( e, n, y + 0.55, y + 3.7, dir, 0.045, 0.045, iron );
			solid.box( e, n, y + 3.7, y + 3.78, dir, 0.12, 0.12, iron );
			solid.box( e, n, y + 4.1, y + 4.2, dir, 0.13, 0.13, iron );
			lamps.add( e, y + 3.94, n, 0, 0, 1, 1.05, 1, 0xffffff );
			// (What it throws on the steps: a round of them, brightest under it.)
			const cx = e - out[ 0 ] * side * 1.2, cy = n - out[ 1 ] * side * 1.2, ring = Array.from( { length: 13 }, ( _, i ) => { const t = i / 12 * Math.PI * 2, q = [ cx + Math.cos( t ) * 4.2, cy + Math.sin( t ) * 4.2 ]; return [ - q[ 0 ], at( ...q ) + 0.2, q[ 1 ] ]; } ), mid = [ - cx, at( cx, cy ) + 0.26, cy ];
			for ( let i = 0; i < 12; i ++ ) { pool.at.push( ...mid, ...ring[ i ], ...ring[ i + 1 ] ); pool.colour.push( 0.62, 0.38, 0.15, 0, 0, 0, 0, 0, 0 ); }

		}

	}

	lamps.build( group, squares, false, TO );
	let shine = null;
	const show = ( mesh, key ) => { const [ x, y ] = key.split( ',' ).map( Number ); mesh.visible = false; group.add( mesh ); squares.push( { mesh, range: TO, half: CELL * 0.75, x: - ( x + 0.5 ) * CELL, z: ( y + 0.5 ) * CELL } ); };
	for ( const [ key, { solid, pool } ] of cells ) {

		const mesh = solid.mesh( material, 'stairs' );
		mesh.receiveShadow = true;
		mesh.castShadow = shadows;
		show( mesh, key );
		if ( ! pool.at.length ) continue;
		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( pool.at, 3 ) );
		geometry.setAttribute( 'color', new Float32BufferAttribute( pool.colour, 3 ) );
		const light = new Mesh( geometry, shine ??= pools() );
		light.name = 'stair light';
		light.renderOrder = 2;
		show( light, key );

	}

	if ( ! ramp.length ) return {};
	const under = new BufferGeometry();
	under.setAttribute( 'position', new Float32BufferAttribute( ramp, 3 ) );
	under.computeVertexNormals();
	const slope = new Mesh( under, new MeshBasicMaterial( { visible: false, side: DoubleSide } ) );
	slope.name = 'stair slope';
	return { count: { stairs: city.stairs.length, treads: count }, solid: slope };

}
