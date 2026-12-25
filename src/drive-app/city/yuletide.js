import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, OctahedronGeometry } from 'three';
import { Copies } from './district.js';
import { NIGHT } from './lighting.js';
import { glowing, painted } from './strung.js';
import { THEMES, YARD, litHouses } from './yuletide-plan.js';

// The strings of lights on Dyker Heights' houses (yuletide-plan.js says which): along the eaves with icicles hanging from
// them, over the ground floor, up the corners, round the lawn, a wreath in the middle; and what they throw on the walls
// and the grass after dark. All the bulbs of a hundred metres are one draw.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 100, TO = TOUCH ? 120 : 260, STEP = TOUCH ? 0.62 : 0.3, BULB = TOUCH ? 0.05 : 0.036;
const chance = ( a, b ) => { const v = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return v - Math.floor( v ); };

// Light on what's near: added to what's there, and only after dark.
function wash() {

	const material = new MeshBasicMaterial( { vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } );
	material.onBeforeCompile = shader => { shader.uniforms.cityDark = NIGHT; shader.fragmentShader = 'uniform float cityDark;\n' + shader.fragmentShader.replace( '#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= cityDark;' ); };
	material.customProgramCacheKey = () => 'yuletide-wash';
	return material;

}

/** Every bulb on a house: add( e, n, up over its ground, colour, size ). */
export function bulbsOf( { out: [ oe, on ], fronts, eave, theme, seed, gap }, add ) {

	const { bulbs } = THEMES[ theme ], icicles = theme === 3 ? 0xdfeaff : 0xfff0cf, high = eave - 0.1, hang = chance( seed, 11 ) < 0.75, belt = eave > 4.6 && chance( seed, 12 ) < 0.7 ? 3.05 : 0;
	let k = 0;
	const run = ( ax, ay, bx, by, h0, h1, step = STEP ) => { const long = Math.hypot( bx - ax, by - ay, h1 - h0 ), count = Math.max( 1, Math.round( long / step ) ); for ( let i = 0; i <= count; i ++ ) { const t = i / count; add( ax + ( bx - ax ) * t, ay + ( by - ay ) * t, h0 + ( h1 - h0 ) * t, bulbs[ k ++ % bulbs.length ], BULB ); } };
	let widest = null;
	for ( const [ ae, an, be, bn ] of fronts ) {

		const long = Math.hypot( be - ae, bn - an ), x = oe * 0.4, y = on * 0.4;
		if ( ! widest || long > widest.long ) widest = { long, e: ( ae + be ) / 2, n: ( an + bn ) / 2, ue: ( be - ae ) / long, un: ( bn - an ) / long };
		run( ae + x, an + y, be + x, bn + y, high, high );
		// (Icicles: short, long, short, middling.)
		if ( hang ) for ( let i = 0, count = Math.round( long / STEP ); i <= count; i ++ ) for ( let j = 1; j <= [ 1, 3, 1, 2 ][ i % 4 ]; j ++ ) { const t = i / count; add( ae + ( be - ae ) * t + x, an + ( bn - an ) * t + y, high - j * 0.15, icicles, BULB * 0.72 ); }
		if ( belt ) run( ae + oe * 0.1, an + on * 0.1, be + oe * 0.1, bn + on * 0.1, belt, belt );
		if ( long > 2.6 ) for ( const [ e, n ] of [ [ ae, an ], [ be, bn ] ] ) run( e + oe * 0.08, n + on * 0.08, e + oe * 0.08, n + on * 0.08, 0.5, high - 0.3, STEP * 1.3 );

	}

	// A wreath with a bow, high in the middle of the widest wall.
	if ( widest.long > 2.6 && eave > 3.4 ) {

		const { e, n, ue, un } = widest, up = belt ? ( belt + eave ) / 2 : eave * 0.68, r = 0.46;
		for ( let i = 0; i < 18; i ++ ) { const a = i / 18 * Math.PI * 2, s = Math.cos( a ) * r; add( e + ue * s + oe * 0.1, n + un * s + on * 0.1, up + Math.sin( a ) * r, 0x2be05a, 0.055 ); }
		for ( const s of [ - 0.1, 0, 0.1 ] ) add( e + ue * s + oe * 0.14, n + un * s + on * 0.14, up - r + 0.02 - Math.abs( s ) * 0.4, 0xff2418, 0.07 );

	}

	// Round the lawn's edge, a gap in it for the walk.
	const deep = gap - YARD;
	if ( deep > 2.4 && chance( seed, 13 ) < 0.6 ) {

		const xs = fronts.flatMap( w => [ - ( w[ 0 ] * on - w[ 1 ] * oe ), - ( w[ 2 ] * on - w[ 3 ] * oe ) ] ), low = Math.min( ...xs ), top = Math.max( ...xs ), mid = ( low + top ) / 2, front = Math.max( ...fronts.map( w => Math.max( w[ 0 ] * oe + w[ 1 ] * on, w[ 2 ] * oe + w[ 3 ] * on ) ) ) + deep - 0.25;
		const at = ( x, y ) => [ - x * on + y * oe, x * oe + y * on ];
		for ( const [ a, b ] of [ [ low + 0.3, mid - 0.7 ], [ mid + 0.7, top - 0.3 ] ] ) if ( b - a > 1 ) run( ...at( a, front ), ...at( b, front ), 0.42, 0.42, STEP * 1.2 );

	}

}

/**
 * @param city the place's ( its buildings, its origin ); at the ground's height
 * @param group what they go in; squares streetlife.js's list of meshes to show when near
 * @returns { yuletide ( houses ) }
 */
export function buildYuletide( city, at, group, squares, now = new Date() ) {

	const houses = city.origin && city.buildings ? litHouses( city, now ) : [];
	if ( ! houses.length ) return {};
	const bulbs = new Copies( painted( new OctahedronGeometry( 1, 0 ), 0xffffff ), glowing( 0.45, 3.4 ), CELL ), thrown = new Map();
	for ( const house of houses ) {

		const { out: [ oe, on ], fronts, eave, theme, gap, e, n } = house, foot = at( e, n ), key = `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`;
		bulbsOf( house, ( x, y, up, hex, size ) => bulbs.add( x, foot + up, y, 0, 0, size, size, size, hex ) );
		if ( ! thrown.has( key ) ) thrown.set( key, { at: [], colour: [] } );
		const into = thrown.get( key ), hex = THEMES[ theme ].wash, r = ( hex >> 16 & 255 ) / 255, g = ( hex >> 8 & 255 ) / 255, b = ( hex & 255 ) / 255;
		const put = ( ...points ) => { for ( const [ x, y, h, k ] of points ) { into.at.push( - x, h, y ); into.colour.push( r * r * k, g * g * k, b * b * k ); } };
		for ( const [ ae, an, be, bn ] of fronts ) {

			// (Up the wall: from the lawn, and down from the eaves.)
			const x = oe * 0.06, y = on * 0.06, rows = [ [ - 0.4, 0.3 ], [ eave * 0.45, 0.1 ], [ eave - 0.1, 0.42 ] ];
			for ( let i = 1; i < rows.length; i ++ ) { const [ [ h0, k0 ], [ h1, k1 ] ] = [ rows[ i - 1 ], rows[ i ] ], A = [ ae + x, an + y, foot + h0, k0 ], B = [ be + x, bn + y, foot + h0, k0 ], C = [ be + x, bn + y, foot + h1, k1 ], D = [ ae + x, an + y, foot + h1, k1 ]; put( A, B, C, A, C, D ); }
			// (Out over the grass, fading.)
			const deep = Math.min( 7, gap - YARD + 1.5 );
			if ( deep < 1.5 ) continue;
			const spot = ( px, py, d, k ) => { const q = px + oe * d, w = py + on * d; return [ q, w, at( q, w ) + 0.07, k ]; };
			for ( const [ d0, k0, d1, k1 ] of [ [ 0, 0.2, deep * 0.5, 0.13 ], [ deep * 0.5, 0.13, deep, 0 ] ] ) put( spot( ae, an, d0, k0 ), spot( ae, an, d1, k1 ), spot( be, bn, d1, k1 ), spot( ae, an, d0, k0 ), spot( be, bn, d1, k1 ), spot( be, bn, d0, k0 ) );

		}

	}

	bulbs.build( group, squares, false, TO );
	const material = wash();
	for ( const [ key, { at: points, colour } ] of thrown ) {

		const geometry = new BufferGeometry(), [ cx, cy ] = key.split( ',' ).map( Number );
		geometry.setAttribute( 'position', new Float32BufferAttribute( points, 3 ) );
		geometry.setAttribute( 'color', new Float32BufferAttribute( colour, 3 ) );
		const mesh = new Mesh( geometry, material );
		mesh.name = 'thrown light';
		mesh.visible = false;
		mesh.renderOrder = 2;
		group.add( mesh );
		squares.push( { mesh, range: TO, half: CELL * 0.7, x: - ( cx + 0.5 ) * CELL, z: ( cy + 0.5 ) * CELL } );

	}

	return { yuletide: houses.length, bulbs: bulbs.count };

}
