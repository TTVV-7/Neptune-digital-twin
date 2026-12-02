// npm run test:excavation: the excavation design (src/excavation-design.js) in Node, no browser.
// Pits saved before per-side methods existed must dig and measure exactly as they did: their
// design surface is compared bit for bit, over a grid, with the first excavations' pitSurface
// (copied below from earthworks.js at 316fb58, with terrain.js's own insideRect and rectFrame),
// for every slope and support, and their volume, bounds, floor and saved params with the old
// figures. Then mixed sides, benches and berms against numerical integration of the surface,
// support levels and members, dig stages, quantities, the comparison of methods and the flags.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MathUtils } from 'three';
import { CELL as TERRAIN_CELL, insideRect, rectBounds, rectFrame, rectsOverlap } from '../src/terrain.js';
import { SUPPORTS, normalizeSupport as oldNormalizeSupport, planShoring, wallSlope } from '../src/shoring.js';
import * as X from '../src/excavation-design.js';
import { findConflicts, quantityRows, sectionDrawing } from '../src/excavation-section-drawing.js';

// --- the first excavations, as earthworks.js had them -------------------------------------------

const OLD_SLOPES = { vertical: 0, '0.5 : 1': 0.5, '1 : 1': 1, '1.5 : 1': 1.5, '2 : 1': 2 };
const SLOPE_REACH = 3;
const CELL = TERRAIN_CELL;

function oldPitSurface( g, x, z, p ) {

	const inside = insideRect( g, x, z );
	if ( g.slope === 0 ) {

		const t = MathUtils.smoothstep( inside, - CELL, CELL );
		return t > 0 ? g.rim - g.depth * p * t : Infinity;

	}

	if ( inside < - SLOPE_REACH ) return Infinity;
	return g.rim - Math.min( g.depth * p, inside / g.slope );

}

function oldNormalizePit( p ) {

	const wanted = Number( p.slope );
	const slope = Object.values( OLD_SLOPES ).reduce( ( best, s ) => Math.abs( s - wanted ) < Math.abs( best - wanted ) ? s : best, 1 );
	return {
		width: clamp( p.width, 1, 200, 10 ),
		length: clamp( p.length, 1, 200, 10 ),
		depth: clamp( p.depth, 0.1, 30, 2 ),
		slope,
		support: oldNormalizeSupport( p.support ),
	};

}

function oldPitVolume( { width, length, depth, slope } ) {

	const z = slope > 0 ? Math.min( depth, Math.min( width, length ) / ( 2 * slope ) ) : depth;
	return width * length * z - slope * ( width + length ) * z * z + 4 / 3 * slope * slope * z ** 3;

}

function oldBracing( across, along ) {

	const corner = across >= 6 ? Math.min( 3.5, across / 4 ) : 0;
	if ( across > 12 ) return { struts: [], corner };
	const from = - along / 2 + Math.max( corner + 1, 1.5 );
	const to = - from;
	if ( to - from < 0.5 ) return { struts: corner ? [] : [ 0 ], corner };
	const n = Math.ceil( ( to - from ) / 4.5 - 0.01 ) + 1;
	return { struts: Array.from( { length: n }, ( _, i ) => from + i * ( to - from ) / ( n - 1 ) ), corner };

}

function clamp( value, min, max, fallback ) {

	const n = Number( value );
	return Number.isFinite( n ) ? Math.min( max, Math.max( min, n ) ) : fallback;

}

// The new surface, as earthworks.js is to use it: rim - depthAt( geom, u, v, depth * p ).
function newSurface( geom, frame, rim, x, z, p ) {

	const [ u, v ] = X.toPit( frame, x, z );
	return rim - X.depthAt( geom, u, v, geom.depth * p );

}

// The supports a pit could have before sides had methods (the secant and contiguous pile walls
// came with them), so the comparisons below stay with what old layouts can hold.
const LEGACY_SUPPORTS = [ 'none', 'trench-box', 'slide-rail', 'hydraulic', 'sheet-piles', 'soldier-piles' ];
assert.deepEqual( LEGACY_SUPPORTS.filter( id => ! Object.values( SUPPORTS ).includes( id ) ), [] );

// --- old pits, exactly as before -------------------------------------------------------------------

test( 'the constants match the terrain\'s', () => {

	assert.equal( X.CELL, TERRAIN_CELL );
	assert.equal( X.SLOPE_REACH, SLOPE_REACH );
	for ( const heading of [ 0, 17.3, 90, 211.25, 359.9 ] ) {

		const a = rectFrame( 12.5, - 40.25, heading, 3, 4 );
		const b = X.pitFrame( { east: 12.5, north: - 40.25, heading } );
		assert.ok( Object.is( a.sin, b.sin ) && Object.is( a.cos, b.cos ), `frame at ${ heading }°` );

	}

} );

test( 'old params: the design surface is bit for bit the old one, for every slope and support', () => {

	let compared = 0;
	for ( const heading of [ 0, 23.7, 135 ] ) {

		for ( const [ width, length ] of [ [ 10, 10 ], [ 20, 10 ], [ 3, 20 ], [ 4.5, 18 ] ] ) {

			for ( const depth of [ 0.6, 2, 5.3 ] ) {

				for ( const slope of Object.values( OLD_SLOPES ) ) {

					for ( const support of [ 'none', 'trench-box', 'sheet-piles' ] ) {

						const old = oldNormalizePit( { width, length, depth, slope, support } );
						const params = X.normaliseExcavation( old );
						const geom = X.excavationGeometry( params );
						const east = 101.3;
						const north = - 57.9;
						const rim = 3.217;
						const g = { ...rectFrame( east, north, heading, width / 2, length / 2 ), depth, slope: wallSlope( old ), rim };
						const frame = X.pitFrame( { east, north, heading } );
						// Bounds as the old pitDesign gave them.
						const b = X.cutBounds( geom );
						assert.deepEqual( rectBounds( { ...g, hw: b.hw, hl: b.hl }, b.margin ), rectBounds( g, ( g.slope > 0 ? SLOPE_REACH : 0 ) + CELL ) );
						const box = rectBounds( g, SLOPE_REACH + 2 );
						for ( const p of [ 0, 0.37, 1 ] ) {

							for ( let x = box.minX; x <= box.maxX; x += 0.37 ) {

								for ( let z = box.minZ; z <= box.maxZ; z += 0.37 ) {

									const a = oldPitSurface( g, x, z, p );
									const n = newSurface( geom, frame, rim, x, z, p );
									if ( ! Object.is( a, n ) ) assert.fail( `${ width }x${ length }x${ depth} slope ${ slope } ${ support } heading ${ heading } p ${ p } at ${ x }, ${ z }: ${ a } then, ${ n } now` );
									compared ++;

								}

							}

						}

					}

				}

			}

		}

	}

	assert.ok( compared > 1e6, `${ compared } points` );
	console.log( `compared ${ compared } points` );

} );

test( 'old params: points on and either side of the edges and corners match too', () => {

	for ( const slope of Object.values( OLD_SLOPES ) ) {

		for ( const support of LEGACY_SUPPORTS ) {

			const old = oldNormalizePit( { width: 7, length: 13, depth: 3, slope, support } );
			const geom = X.excavationGeometry( X.normaliseExcavation( old ) );
			const heading = 61;
			const g = { ...rectFrame( 0, 0, heading, 3.5, 6.5 ), depth: 3, slope: wallSlope( old ), rim: - 1.5 };
			const frame = X.pitFrame( { east: 0, north: 0, heading } );
			for ( const du of [ - 3.01, - 3, - 0.5, - 0.25, 0, 1e-9, 0.25, 0.5, 1.7 ] ) {

				for ( const [ u0, v0 ] of [ [ 3.5, 0 ], [ - 3.5, 2 ], [ 0, 6.5 ], [ 1, - 6.5 ], [ 3.5, 6.5 ], [ - 3.5, - 6.5 ] ] ) {

					const u = u0 + Math.sign( u0 || 1 ) * du;
					const v = v0 + Math.sign( v0 || 1 ) * du;
					const { east, north } = X.pitToEnu( frame, u, v );
					for ( const p of [ 0, 0.5, 1 ] ) assert.ok( Object.is( oldPitSurface( g, - east, north, p ), newSurface( geom, frame, - 1.5, - east, north, p ) ), `${ slope } ${ support } at ${ u }, ${ v }` );

				}

			}

		}

	}

} );

test( 'old params: volume, floor and saved params as before', () => {

	for ( const slope of Object.values( OLD_SLOPES ) ) {

		for ( const support of LEGACY_SUPPORTS ) {

			for ( const [ width, length, depth ] of [ [ 10, 10, 2 ], [ 20, 10, 2 ], [ 12, 12, 5 ], [ 3, 20, 3 ], [ 6, 6, 4 ], [ 200, 150, 30 ] ] ) {

				const old = oldNormalizePit( { width, length, depth, slope, support } );
				const params = X.normaliseExcavation( old );
				const geom = X.excavationGeometry( params );
				const want = oldPitVolume( { ...old, slope: wallSlope( old ) } );
				const got = X.cutVolume( geom );
				assert.ok( Math.abs( got - want ) <= 1e-9 * Math.max( 1, want ), `${ width }x${ length }x${ depth } ${ slope } ${ support }: ${ got } against ${ want }` );
				const s = wallSlope( old );
				const shape = X.outlines( geom );
				const w = width - 2 * s * depth;
				const l = length - 2 * s * depth;
				if ( w > 0 && l > 0 ) {

					assert.ok( Math.abs( shape.floorSize.width - w ) < 1e-9 && Math.abs( shape.floorSize.length - l ) < 1e-9 );

				} else {

					assert.equal( shape.floor, null );
					assert.ok( Math.abs( shape.meets - Math.min( width, length ) / 2 / s ) < 1e-6, `meets ${ shape.meets }` );

				}

				assert.deepEqual( shape.topSize, { width, length } );
				// Saved again, byte for byte.
				assert.equal( JSON.stringify( X.saveExcavation( params ) ), JSON.stringify( old ) );

			}

		}

	}

} );

test( 'old params: normalised the old way, with the new keys at their defaults', () => {

	const cases = [ {}, { width: 'x', depth: - 4, slope: 'steep' }, { width: 500, length: 0.2, depth: 99 }, { slope: 1.5, support: 'sheet-piles' }, { slope: 0, support: 'bogus' }, { width: 3, length: 20, depth: 3, slope: 2, support: 'trench-box' } ];
	for ( const p of cases ) {

		const old = oldNormalizePit( p );
		const params = X.normaliseExcavation( p );
		assert.deepEqual( Object.keys( params ).slice( 0, 5 ), [ 'width', 'length', 'depth', 'slope', 'support' ] );
		for ( const key of Object.keys( old ) ) assert.equal( params[ key ], old[ key ], `${ key } of ${ JSON.stringify( p ) }` );
		assert.equal( params.method, old.support === 'none' ? 'slope' : 'shore' );
		for ( const [ key, value ] of Object.entries( X.DEFAULTS ) ) assert.equal( params[ key ], value, key );
		// Normalising twice changes nothing.
		assert.deepEqual( X.normaliseExcavation( params ), params );

	}

} );

test( 'old params: plans as shoring.js makes them, and the classic waler, struts and braces where it put them', () => {

	// shoring.js is untouched here: its plans for old params are still its own.
	assert.match( planShoring( { width: 12, length: 12, depth: 5, slope: 1, support: 'sheet-piles' } ).summary, /^80 sheets, 48 m of wall, 9\.0 m long each/ );
	for ( const [ width, length, depth ] of [ [ 12, 12, 5 ], [ 20, 8, 6 ], [ 8, 30, 4.5 ], [ 14, 40, 7 ], [ 4, 18, 3 ], [ 5, 5, 5 ] ] ) {

		const params = X.normaliseExcavation( { width, length, depth, slope: 1, support: 'sheet-piles' } );
		const geom = X.excavationGeometry( params );
		const plan = X.bracingPlan( params, geom );
		assert.equal( plan.type, 'classic' );
		const braced = depth > 4;
		assert.equal( plan.toe, Math.max( 1.5, depth * ( braced ? 0.6 : 1 ) ) );
		assert.equal( plan.pileLength[ 'sheet-piles' ], Math.ceil( ( 1 + depth + plan.toe ) * 2 ) / 2 );
		assert.deepEqual( plan.levels, [ 0.7 ] );
		const walers = plan.members.filter( m => m.type === 'waler' );
		assert.equal( walers.length, 4 );
		// shoring.js: the waler along each wall, wall length less the sheets' depth, 0.37 m in.
		const h = 0.19;
		for ( const m of walers ) {

			const along = m.side === 1 || m.side === 3 ? width : length;
			assert.ok( Math.abs( m.length - ( along - 2 * h ) ) < 1e-9, `waler ${ m.length }` );
			assert.equal( m.a[ 1 ], - 0.7 );

		}

		const [ across, long ] = width > length ? [ length, width ] : [ width, length ];
		const legacy = braced ? oldBracing( across, long ) : { struts: [], corner: 0 };
		const struts = plan.members.filter( m => m.type === 'strut' );
		assert.equal( struts.length, legacy.struts.length );
		const face = h + 0.36;
		const turned = width > length;
		legacy.struts.forEach( ( s, i ) => {

			// toFrame( across, along, turned ) in shoring.js.
			const at = ( a, b ) => turned ? [ b, - 0.7, a ] : [ a, - 0.7, b ];
			const want = [ at( - across / 2 + face, s ), at( across / 2 - face, s ) ];
			const got = [ struts[ i ].a, struts[ i ].b ].sort( ( p, q ) => ( p[ 0 ] + p[ 2 ] ) - ( q[ 0 ] + q[ 2 ] ) );
			want.sort( ( p, q ) => ( p[ 0 ] + p[ 2 ] ) - ( q[ 0 ] + q[ 2 ] ) );
			for ( let k = 0; k < 2; k ++ ) for ( let c = 0; c < 3; c ++ ) assert.ok( Math.abs( got[ k ][ c ] - want[ k ][ c ] ) < 1e-9, `strut ${ i } ${ JSON.stringify( got ) } against ${ JSON.stringify( want ) }` );

		} );
		const corners = plan.members.filter( m => m.type === 'corner' );
		assert.equal( corners.length, legacy.corner ? 4 : 0 );
		// Each brace cuts across its corner, its legs `corner` along the walls from the waler faces.
		for ( const m of corners ) assert.ok( Math.abs( m.length - Math.hypot( legacy.corner - face, legacy.corner - face ) ) < 1e-9, `corner brace ${ m.length }` );

	}

	// Soldier piles were never braced.
	const soldier = X.planExcavation( { width: 12, length: 12, depth: 6, slope: 1, support: 'soldier-piles' } );
	assert.equal( soldier.plan.type, 'classic' );
	assert.deepEqual( soldier.plan.levels, [] );
	assert.equal( soldier.plan.toe, 4.5 );
	assert.equal( soldier.plan.members.length, 0 );
	// Finished, as they were saved.
	assert.equal( soldier.stage.index, soldier.stages.length - 1 );
	assert.equal( soldier.stage.dig, 6 );

} );

// --- the new params ---------------------------------------------------------------------------------

test( 'saving leaves out what isn\'t needed, and comes back the same', () => {

	const cases = [
		X.newExcavationParams( { width: 14, length: 22 } ),
		{ width: 30, length: 20, depth: 9, method: 'sides', side1: 'secant-piles', side2: 'slope', side3: 'bench', side4: 'contiguous-piles', soil: 'B', slopeBy: 'soil', bracing: 'tiebacks', levels: '2, 5.5', toe: 4, anchorAngle: 25, stage: 3, groundwater: 1.2, outline: 'floor' },
		{ width: 4, length: 30, depth: 3.5, support: 'trench-box', ends: 'sloped', slopeBy: 'soil' },
		{ width: 10, length: 10, depth: 4.8, method: 'bench', benchHeight: 1, benchWidth: 2, soil: 'A' },
	];
	for ( const p of cases ) {

		const params = X.normaliseExcavation( p );
		const saved = X.saveExcavation( params );
		assert.deepEqual( X.normaliseExcavation( JSON.parse( JSON.stringify( saved ) ) ), params );
		for ( const key of [ 'width', 'length', 'depth', 'slope', 'support' ] ) assert.ok( key in saved );

	}

	const fresh = X.saveExcavation( X.normaliseExcavation( X.newExcavationParams( { width: 14, length: 22 } ) ) );
	assert.deepEqual( fresh, { width: 14, length: 22, depth: 2, slope: 1, support: 'none', outline: 'floor', slopeBy: 'soil', bracing: 'auto' } );

} );

test( 'method follows support for sloped and shored, so setting support still shores a pit', () => {

	const merge = ( params, patch ) => X.normaliseExcavation( { ...params, ...patch } );
	let p = X.normaliseExcavation( { support: 'sheet-piles' } );
	assert.equal( p.method, 'shore' );
	p = merge( p, { support: 'none' } );
	assert.equal( p.method, 'slope' );
	p = merge( p, { support: 'trench-box' } );
	assert.equal( p.method, 'shore' );
	// Without the patch, picking shored on an unsupported pit does nothing; with it, it shores.
	assert.equal( merge( X.normaliseExcavation( {} ), { method: 'shore' } ).method, 'slope' );
	p = merge( X.normaliseExcavation( {} ), X.methodPatch( 'shore', X.normaliseExcavation( {} ) ) );
	assert.equal( p.method, 'shore' );
	assert.equal( p.support, X.DEFAULT_WALL );
	p = merge( p, X.methodPatch( 'bench', p ) );
	assert.equal( p.method, 'bench' );
	assert.equal( p.support, X.DEFAULT_WALL );
	p = merge( p, X.methodPatch( 'shore', p ) );
	assert.equal( p.support, X.DEFAULT_WALL );
	p = merge( p, X.methodPatch( 'sides', p ) );
	assert.deepEqual( [ p.side1, p.side2, p.side3, p.side4 ], Array( 4 ).fill( 'sheet-piles' ) );
	p = merge( X.normaliseExcavation( { support: 'hydraulic' } ), X.methodPatch( 'sides', X.normaliseExcavation( { support: 'hydraulic' } ) ) );
	assert.deepEqual( [ p.side1, p.side2, p.side3, p.side4 ], Array( 4 ).fill( 'sheet-piles' ) );
	p = merge( p, X.methodPatch( 'slope', p ) );
	assert.deepEqual( [ p.method, p.support ], [ 'slope', 'none' ] );

} );

test( 'sides are numbered clockwise from the front, and named by compass', () => {

	assert.deepEqual( [ 1, 2, 3, 4 ].map( n => X.sideCompass( 0, n ) ), [ 'N', 'E', 'S', 'W' ] );
	assert.deepEqual( [ 1, 2, 3, 4 ].map( n => X.sideCompass( 100, n ) ), [ 'E', 'S', 'W', 'N' ] );
	assert.deepEqual( [ 1, 2, 3, 4 ].map( n => X.sideCompass( 310, n ) ), [ 'NW', 'NE', 'SE', 'SW' ] );
	assert.equal( X.sideLabel( 45, 2 ), 'side 2 (SE)' );
	// Side 1 is +v, side 2 +u: a point just inside side 2's edge is shallow only near side 2.
	const geom = X.excavationGeometry( X.normaliseExcavation( { width: 10, length: 20, depth: 4, method: 'sides', side2: 'slope', side1: 'sheet-piles', side3: 'sheet-piles', side4: 'sheet-piles', slope: 1 } ) );
	assert.ok( Math.abs( X.depthAt( geom, 4, 0, 4 ) - 1 ) < 1e-12 );
	assert.equal( X.depthAt( geom, - 4, 0, 4 ), 4 );

} );

// Volume below flat ground at the rim, by summing the surface over a fine grid.
function integrate( geom, cap = geom.depth, step = 0.05 ) {

	const [ front, right, back, left ] = geom.sides;
	let sum = 0;
	for ( let u = - left.top - 1 + step / 2; u < right.top + 1; u += step ) {

		for ( let v = - back.top - 1 + step / 2; v < front.top + 1; v += step ) sum += Math.max( 0, X.depthAt( geom, u, v, cap ) );

	}

	return sum * step * step;

}

test( 'mixed sides: corners from the minimum, and volumes as integrated', () => {

	// Floor 10 x 20, 4 m deep: side 1 shored, side 2 sloped 1 : 1, side 3 benched, side 4 sloped.
	const params = X.normaliseExcavation( { width: 10, length: 20, depth: 4, outline: 'floor', method: 'sides', side1: 'sheet-piles', side2: 'slope', side3: 'bench', side4: 'slope', slope: 1, soil: 'A' } );
	const geom = X.excavationGeometry( params );
	const [ front, right, back, left ] = geom.sides;
	assert.deepEqual( [ front.toe, right.toe, back.toe, left.toe ], [ 10, 5, 10, 5 ] );
	assert.equal( right.top, 9 );
	assert.equal( front.top, 10 );
	// Four 1 m risers with 1.5 m benches: the top 4.5 m out.
	assert.deepEqual( [ back.steps, back.rise, back.benchWidth, back.run ], [ 4, 1, 1.5, 4.5 ] );
	// In the slope's wing beside the wall: the slope's depth, right up to the wall; none past it.
	assert.equal( X.depthAt( geom, 7, 9, 4 ), 2 );
	assert.equal( X.depthAt( geom, 7, 10.6, 4 ), - Infinity );
	// Where the slope and the benches meet: the shallower of the two.
	assert.equal( X.depthAt( geom, 7, - 12, 4 ), Math.min( 2, 2 ) );
	assert.equal( X.depthAt( geom, 6, - 13.5, 4 ), Math.min( 3, 1 ) );
	// Wall area: the full depth over the floor edge, and the slopes' triangles each side.
	assert.ok( Math.abs( X.exposedArea( geom, front ) - ( 10 * 4 + 2 * 4 * 4 / 2 ) ) < 1e-9 );
	assert.equal( front.length, 18 );
	const exact = X.cutVolume( geom );
	const summed = integrate( geom );
	assert.ok( Math.abs( summed - exact ) / exact < 0.003, `${ summed } summed, ${ exact } exact` );
	// The same with the rectangle as the top: the floor smaller instead.
	const top = X.excavationGeometry( { ...params, outline: 'top' } );
	assert.deepEqual( X.outlines( top ).topSize, { width: 10, length: 20 } );
	assert.deepEqual( X.outlines( top ).floorSize, { width: 2, length: 15.5 } );
	const exactTop = X.cutVolume( top );
	assert.ok( Math.abs( integrate( top ) - exactTop ) / exactTop < 0.003 );

} );

test( 'slopes from the soil, and all four sides sloped at once', () => {

	for ( const [ soil, s ] of [ [ 'A', 0.75 ], [ 'B', 1 ], [ 'C', 1.5 ], [ 'wet', 3 ] ] ) {

		const params = X.normaliseExcavation( { width: 10, length: 20, depth: 4, outline: 'floor', slopeBy: 'soil', soil } );
		assert.equal( X.slopeOf( params ), s );
		const geom = X.excavationGeometry( params );
		// V = W L D + ( W Sy + L Sx ) D² / 2 + Sx Sy D³ / 3 over the floor.
		const S = 2 * s;
		const want = 10 * 20 * 4 + ( 10 * S + 20 * S ) * 16 / 2 + S * S * 64 / 3;
		assert.ok( Math.abs( X.cutVolume( geom ) - want ) < 1e-9, soil );
		assert.ok( Math.abs( integrate( geom, 4, 0.1 ) - want ) / want < 0.003, soil );

	}

	// The research's example: a 10 x 20 m floor 4 m deep at 1.5 : 1 cuts 1,712 m³, shored 800 m³.
	const list = X.compareMethods( X.normaliseExcavation( { width: 10, length: 20, depth: 4, outline: 'floor', slopeBy: 'soil', soil: 'C' } ) );
	assert.equal( Math.round( list[ 0 ].volume ), 1712 );
	assert.deepEqual( list[ 0 ].top, { width: 22, length: 32 } );
	const shored = list.find( o => o.method === 'shore' );
	assert.equal( Math.round( shored.volume ), 800 );
	assert.match( X.comparisonText( list ), /Shored instead: 912 m³ less cut, top 10\.0 × 20\.0 m\./ );
	assert.ok( ! list.slice( 1 ).some( o => o.method === 'slope' ), 'not compared with itself' );

} );

test( 'benches: risers of 1.2 m at most, 1.5 times as wide, and their volume', () => {

	const p = X.normaliseExcavation( { width: 12, length: 12, depth: 4.8, outline: 'floor', method: 'bench', soil: 'A' } );
	const geom = X.excavationGeometry( p );
	const side = geom.sides[ 0 ];
	assert.deepEqual( [ side.steps, side.rise ], [ 4, 1.2 ] );
	assert.ok( Math.abs( side.benchWidth - 1.8 ) < 1e-12 );
	// The research: four 1.2 m steps put the rim 5.4 m out.
	assert.ok( Math.abs( side.run - 5.4 ) < 1e-12 );
	const exact = X.cutVolume( geom );
	assert.ok( Math.abs( integrate( geom, 4.8, 0.05 ) - exact ) / exact < 0.003, `${ exact }` );
	// By hand: four slabs, each 3.6 m bigger round than the one below.
	let byHand = 0;
	for ( let k = 0; k < 4; k ++ ) byHand += ( 12 + 2 * 1.8 * k ) ** 2 * 1.2;
	assert.ok( Math.abs( exact - byHand ) < 1e-9 );
	// A riser height set: the steps divide the depth evenly, none taller than it.
	const set = X.excavationGeometry( X.normaliseExcavation( { ...p, benchHeight: 1, benchWidth: 2.5 } ) ).sides[ 0 ];
	assert.deepEqual( [ set.steps, set.rise, set.benchWidth ], [ 5, 0.96, 2.5 ] );
	// Shallow: one riser, a vertical cut.
	assert.equal( X.excavationGeometry( X.normaliseExcavation( { ...p, depth: 1 } ) ).sides[ 0 ].profile, 'vertical' );

} );

test( 'trench systems shore the whole pit; their ends can be sloped', () => {

	const box = X.excavationGeometry( X.normaliseExcavation( { width: 3, length: 20, depth: 3, support: 'trench-box', slope: 1 } ) );
	assert.ok( box.trench );
	assert.deepEqual( box.sides.map( s => s.profile ), Array( 4 ).fill( 'vertical' ) );
	const sloped = X.excavationGeometry( X.normaliseExcavation( { width: 3, length: 20, depth: 3, support: 'trench-box', slope: 1, ends: 'sloped', outline: 'floor' } ) );
	// The ends (front and back of a trench along its length) slope; the long walls take the box.
	assert.deepEqual( sloped.sides.map( s => s.method ), [ 'slope', 'trench', 'slope', 'trench' ] );
	assert.deepEqual( X.outlines( sloped ).topSize, { width: 3, length: 26 } );
	// Wider than long: the ends are right and left. Slide rail lines all four regardless.
	assert.deepEqual( X.excavationGeometry( X.normaliseExcavation( { width: 20, length: 3, depth: 3, support: 'hydraulic', ends: 'sloped' } ) ).sides.map( s => s.method ), [ 'trench', 'slope', 'trench', 'slope' ] );
	assert.deepEqual( X.excavationGeometry( X.normaliseExcavation( { width: 4, length: 9, depth: 3, support: 'slide-rail', ends: 'sloped' } ) ).sides.map( s => s.method ), Array( 4 ).fill( 'trench' ) );
	// Not per side.
	assert.equal( X.normaliseExcavation( { method: 'sides', side1: 'trench-box' } ).side1, 'slope' );

} );

// --- support levels -------------------------------------------------------------------------------

test( 'levels: suggested about every 4.5 m, the first within 2 m, or as typed', () => {

	// A pit's own levels: the first a quarter of the depth down, 2 m at most, then as few gaps as
	// keep each, and the last to the floor, at most 4.5 m.
	const table = { 4.5: [ 1.15 ], 6: [ 1.5 ], 7: [ 1.75, 4.4 ], 8: [ 2, 5 ], 8.5: [ 2, 5.25 ], 9: [ 2, 5.5 ], 10: [ 2, 6 ], 12: [ 2, 5.35, 8.65 ], 15: [ 2, 6.35, 10.65 ] };
	for ( const [ D, levels ] of Object.entries( table ) ) assert.deepEqual( X.pitLevels( Number( D ) ), levels, D );
	for ( let D = 4.1; D <= 30; D += 0.7 ) {

		const levels = X.pitLevels( D );
		assert.ok( levels[ 0 ] <= 2, `${ D }: ${ levels }` );
		for ( let i = 1; i < levels.length; i ++ ) assert.ok( levels[ i ] - levels[ i - 1 ] <= 4.55, `${ D }: ${ levels }` );
		assert.ok( D - levels[ levels.length - 1 ] <= 4.55, `${ D }: ${ levels }` );

	}

	// Trenches and manholes keep theirs: the first within 1.5 m, then every 3 m or so.
	assert.deepEqual( X.suggestedLevels( 3 ), [ 0.75 ] );
	assert.deepEqual( X.suggestedLevels( 5 ), [ 1.25, 3.15 ] );
	assert.deepEqual( X.suggestedLevels( 6 ), [ 1.5, 3.75 ] );
	assert.deepEqual( X.suggestedLevels( 10 ), [ 1.5, 4.35, 7.15 ] );
	assert.deepEqual( X.suggestedLevels( 12 ), [ 1.5, 4.15, 6.75, 9.4 ] );

	assert.equal( X.normaliseExcavation( { levels: ' 4.5;1.5 , 1.6, x, 7.52 , -2' } ).levels, '1.5, 4.5, 7.5' );
	const plan = X.bracingPlan( X.normaliseExcavation( { width: 10, length: 20, depth: 6, support: 'sheet-piles', bracing: 'struts', levels: '1, 3, 6.5' } ) );
	assert.deepEqual( plan.levels, [ 1, 3 ] );
	assert.deepEqual( plan.dropped, [ 6.5 ] );
	assert.equal( plan.suggested, false );

} );

test( 'how many supports: a number of levels and a spacing along the walls, or as suggested', () => {

	const pit = { width: 60, length: 40, depth: 9, outline: 'floor', method: 'shore', support: 'sheet-piles', bracing: 'rakers' };
	const plan = extra => X.bracingPlan( X.normaliseExcavation( { ...pit, ...extra } ) );
	const count = ( extra, type ) => plan( extra ).members.filter( m => m.type === type ).length;

	// A number of levels: the first within 2 m, the rest of the depth split evenly; typed levels win.
	assert.deepEqual( plan( {} ).levels, X.pitLevels( 9 ) );
	assert.deepEqual( X.pitLevels( 9, 1 ), [ 2 ] );
	assert.deepEqual( X.pitLevels( 9, 2 ), [ 2, 5.5 ] );
	assert.deepEqual( plan( { levelCount: 3 } ).levels, X.pitLevels( 9, 3 ) );
	assert.equal( plan( { levelCount: 3 } ).suggested, false );
	assert.deepEqual( plan( { levelCount: 1, levels: '2, 5' } ).levels, [ 2, 5 ] );
	// No more than leave half a metre between them.
	assert.equal( X.suggestedLevels( 3, 12 ).length, 4 );
	assert.equal( X.pitLevels( 3, 12 ).length, 4 );

	// Spacing: fewer rakers and kickers (one each a level), struts and tiebacks the same way.
	const rakers = count( {}, 'raker' );
	assert.equal( count( {}, 'kicker' ), rakers );
	assert.ok( count( { spacing: 12 }, 'raker' ) < rakers * 0.65, `${ count( { spacing: 12 }, 'raker' ) } of ${ rakers }` );
	// 9 m deep is two levels now, not three.
	assert.equal( count( { levelCount: 1 }, 'raker' ) * 2, rakers );
	const struts = { width: 30, length: 14, bracing: 'struts' };
	assert.ok( count( { ...struts, spacing: 8 }, 'strut' ) < count( struts, 'strut' ) );
	const tiebacks = { bracing: 'tiebacks' };
	assert.ok( count( { ...tiebacks, spacing: 5 }, 'tieback' ) < count( tiebacks, 'tieback' ) / 2 + 1 );
	assert.equal( X.supportSpacing( { spacing: 0 }, 'rakers' ), X.PIT_STRUT_SPACING );
	assert.equal( X.supportSpacing( { spacing: 0 }, 'struts' ), 6 );
	assert.equal( X.supportSpacing( { spacing: 0 }, 'tiebacks' ), X.ANCHOR_SPACING );
	// Rakers and struts 6 m apart on W610 walers; 4 m apart, W360; tiebacks 2.4 m apart, W360.
	assert.deepEqual( plan( {} ).waler, { size: 'W610', depth: 0.61 } );
	assert.deepEqual( plan( { spacing: 4 } ).waler, { size: 'W360', depth: 0.36 } );
	assert.deepEqual( plan( { width: 10, length: 30, bracing: 'struts' } ).waler, { size: 'W610', depth: 0.61 } );
	assert.deepEqual( plan( { bracing: 'tiebacks' } ).waler, { size: 'W360', depth: 0.36 } );
	const raker = plan( {} ).members.find( m => m.type === 'raker' && m.side === 1 );
	assert.ok( Math.abs( - raker.a[ 2 ] - ( 20 - 0.19 - 0.61 ) ) < 1e-9, 'the rakers bear on the W610\'s face' );

	// Clamped, and left out of a save at their defaults so pits saved before save the same.
	const n = X.normaliseExcavation( { spacing: 0.3, levelCount: 40 } );
	assert.equal( n.spacing, X.MIN_SPACING );
	assert.equal( n.levelCount, 12 );
	assert.equal( X.normaliseExcavation( { spacing: 99 } ).spacing, X.MAX_SPACING );
	assert.equal( X.normaliseExcavation( { levelCount: - 2 } ).levelCount, 0 );
	const saved = X.saveExcavation( X.normaliseExcavation( pit ) );
	assert.ok( ! ( 'spacing' in saved ) && ! ( 'levelCount' in saved ), JSON.stringify( saved ) );
	assert.deepEqual( X.saveExcavation( X.normaliseExcavation( { ...pit, spacing: 9, levelCount: 2 } ) ), { ...saved, levelCount: 2, spacing: 9 } );

	// Said so: a spacing over the usual, and what fewer levels leave unsupported.
	const flags = X.excavationFlags( X.normaliseExcavation( { ...pit, spacing: 9, levelCount: 1 } ) ).map( f => f.id );
	assert.ok( flags.includes( 'spacing' ) && flags.includes( 'last-level' ), flags.join() );
	assert.ok( ! X.excavationFlags( X.normaliseExcavation( pit ) ).some( f => f.id === 'spacing' ) );

} );

test( 'suggested: cantilever to 4 m, struts across narrow pits, tiebacks for wide ones', () => {

	const at = ( width, length, depth, extra = {} ) => X.planExcavation( { width, length, depth, support: 'sheet-piles', bracing: 'auto', outline: 'floor', ...extra } );
	const count = ( d, type ) => d.plan.members.filter( m => m.type === type ).length;
	// Cantilever up to 4 m, with a 1.5 H toe.
	const shallow = at( 10, 20, 4 );
	assert.equal( shallow.plan.type, 'none' );
	assert.equal( shallow.plan.toe, 6 );
	assert.ok( shallow.flags.every( f => f.id !== 'cantilever' ) );
	// 8 m deep, 10 m across: two levels of W610 walers and struts across the 10 m width, corner
	// braces, a 0.5 H toe.
	const deep = at( 10, 30, 8 );
	assert.equal( deep.plan.type, 'struts' );
	assert.deepEqual( deep.plan.levels, [ 2, 5 ] );
	assert.equal( deep.plan.waler.size, 'W610' );
	assert.equal( deep.plan.toe, 4 );
	assert.deepEqual( deep.plan.struts.across, [ 2, 4 ] );
	assert.ok( Math.abs( deep.plan.struts.span - ( 10 - 2 * ( 0.19 + 0.61 ) ) ) < 1e-9 );
	assert.equal( deep.plan.struts.kingPosts, 0 );
	assert.equal( count( deep, 'kingpost' ), 0 );
	const struts = deep.plan.members.filter( m => m.type === 'strut' );
	assert.equal( struts.length, deep.plan.struts.positions.length * deep.plan.levels.length );
	// Along u, square across: same z, x from one face to the other.
	for ( const s of struts ) assert.ok( Math.abs( s.a[ 2 ] - s.b[ 2 ] ) < 1e-12 && Math.abs( Math.abs( s.a[ 0 ] - s.b[ 0 ] ) - deep.plan.struts.span ) < 1e-9 );
	const gaps = deep.plan.struts.positions.slice( 1 ).map( ( t, i ) => t - deep.plan.struts.positions[ i ] );
	assert.ok( gaps.every( g => g <= 6 + 1e-9 ) );
	assert.equal( count( deep, 'corner' ), 4 * 2 );
	assert.equal( count( deep, 'waler' ), 4 * 2 );
	// 16 m across (14.4 m clear): tiebacks all round, nothing inside the pit.
	const wide = at( 16, 30, 8 );
	assert.equal( wide.plan.type, 'tiebacks' );
	assert.deepEqual( wide.plan.sideTypes, { 1: 'tiebacks', 2: 'tiebacks', 3: 'tiebacks', 4: 'tiebacks' } );
	for ( const type of [ 'strut', 'corner', 'kingpost' ] ) assert.equal( count( wide, type ), 0, type );
	// The owner's pit: 20 x 30 m, 8.5 m deep, sheet piles all round. Tiebacks at 2 and 5.25 m on all
	// four walls, about 2.4 m apart, and nothing inside it.
	const owner = at( 20, 30, 8.5 );
	assert.equal( owner.plan.type, 'tiebacks' );
	assert.deepEqual( owner.plan.levels, [ 2, 5.25 ] );
	for ( const type of [ 'strut', 'corner', 'kingpost', 'raker', 'kicker' ] ) assert.equal( count( owner, type ), 0, type );
	for ( const side of owner.geom.sides ) {

		const walers = owner.plan.members.filter( m => m.type === 'waler' && m.side === side.n && m.level === 0 );
		assert.equal( walers.length, 1 );
		const each = owner.plan.members.filter( m => m.type === 'tieback' && m.side === side.n && m.level === 0 ).length;
		assert.equal( each, Math.max( 1, Math.round( walers[ 0 ].length / 2.4 ) ), `side ${ side.n }` );

	}

	assert.ok( owner.plan.anchors[ 1 ].rows[ 0 ].bondCentre > 4.5 );
	assert.ok( ! owner.flags.some( f => f.id.startsWith( 'anchor-cover' ) ) );
	// No suggested plan fails its own cover check: from 4 to 15 m deep and 6 to 60 m wide, the top
	// row of tiebacks goes low enough for 4.5 m of soil over its bond zone (a 4.5 m deep, 20 m wide
	// pit's single row 1.45 m down, not a quarter of the depth).
	for ( let depth = 4; depth <= 15; depth += 0.5 ) for ( const width of [ 6, 10, 14, 20, 30, 45, 60 ] ) {

		const pit = at( width, Math.max( width, 30 ), depth );
		assert.ok( ! pit.flags.some( f => f.id.startsWith( 'anchor-cover' ) ), `${ width } m wide, ${ depth } m deep: ${ pit.plan.levels }` );

	}

	const single = at( 20, 30, 4.5 );
	assert.equal( single.plan.type, 'tiebacks' );
	assert.deepEqual( single.plan.levels, [ 1.45 ] );
	assert.ok( single.plan.anchors[ 1 ].rows[ 0 ].bondCentre >= 4.5 );
	// 30 m across: tiebacks (rakers before). Struts asked for anyway are flagged, with king posts
	// past 15 m.
	const huge = at( 30, 40, 8 );
	assert.equal( huge.plan.type, 'tiebacks' );
	assert.ok( Object.values( huge.plan.sideTypes ).every( t => t === 'tiebacks' ) );
	const forced = at( 30, 40, 8, { bracing: 'struts' } );
	assert.equal( forced.plan.type, 'struts' );
	assert.ok( forced.flags.some( f => f.id === 'strut-span' ) );
	assert.equal( forced.plan.struts.kingPosts, Math.ceil( forced.plan.struts.span / 15 ) - 1 );
	assert.equal( count( forced, 'kingpost' ), forced.plan.struts.kingPosts * forced.plan.struts.positions.length );
	// 14.4 m struts asked for: no king posts (under 15 m).
	const asked = at( 16, 30, 8, { bracing: 'struts' } );
	assert.ok( Math.abs( asked.plan.struts.span - 14.4 ) < 1e-9 );
	assert.equal( count( asked, 'kingpost' ), 0 );
	assert.ok( ! asked.flags.some( f => f.id === 'king-posts' ) );

} );

test( 'a shaped pit: struts between facing edges 12 m apart or less, else tiebacks, round an inside corner too', () => {

	const L = [ [ 0, 0 ], [ 20, 0 ], [ 20, 8 ], [ 8, 8 ], [ 8, 20 ], [ 0, 20 ] ];
	const d = X.planExcavation( { depth: 6, method: 'shore', support: 'sheet-piles', bracing: 'auto', points: L } );
	assert.equal( d.plan.type, 'tiebacks' );
	assert.ok( Object.values( d.plan.sideTypes ).every( t => t === 'tiebacks' ) );
	assert.ok( ! d.flags.some( f => f.id === 'needs-bracing-design' ) );
	const corner = d.flags.find( f => f.id === 'tieback-inside-corner' );
	assert.equal( corner.level, 'note' );
	assert.match( corner.text, /^Tiebacks from E3 and E4 would cross in the ground behind the inside corner at point 4: \d+ left out; stagger their levels or splay them \(the engineer's call\)/ );
	// E3 and E4 are 12 m long, as E1 and E6 nearly are: they get fewer than a straight edge would.
	const per = n => d.plan.members.filter( m => m.type === 'tieback' && m.side === n && m.level === 0 ).length;
	const straight = Math.round( 12 / 2.4 );
	assert.ok( per( 3 ) < straight && per( 4 ) < straight, `${ per( 3 ) }, ${ per( 4 ) }` );
	assert.equal( d.plan.anchors[ 3 ].rows[ 0 ].count, per( 3 ) );
	// The tendons left near the corner come no closer than 1.5 m on plan.
	const plan = m => [ [ m.a[ 0 ], m.a[ 2 ] ], [ m.b[ 0 ], m.b[ 2 ] ] ];
	const near = d.plan.members.filter( m => m.type === 'tieback' && m.level === 0 && ( m.side === 3 || m.side === 4 ) );
	for ( const p of near.filter( m => m.side === 3 ) ) for ( const q of near.filter( m => m.side === 4 ) ) assert.ok( segmentGap( plan( p ), plan( q ) ) >= 1.5 - 1e-9 );
	// The pentagon (no edges facing): tiebacks.
	const pentagon = Array.from( { length: 5 }, ( _, i ) => [ 16 * Math.cos( Math.PI / 2 + i * 2 * Math.PI / 5 ), 16 * Math.sin( Math.PI / 2 + i * 2 * Math.PI / 5 ) ].map( x => Math.round( x * 100 ) / 100 ) );
	assert.equal( X.planExcavation( { depth: 6, method: 'shore', support: 'soldier-piles', bracing: 'auto', points: pentagon } ).plan.type, 'tiebacks' );
	// Edges facing 10 m apart: struts; 20 m apart: tiebacks, unless struts are asked for.
	const box = ( w, extra = {} ) => X.planExcavation( { depth: 8, method: 'shore', support: 'sheet-piles', bracing: 'auto', points: [ [ 0, 0 ], [ 30, 0 ], [ 30, w ], [ 0, w ] ], ...extra } );
	assert.equal( box( 10 ).plan.type, 'struts' );
	assert.equal( box( 20 ).plan.type, 'tiebacks' );
	assert.equal( box( 20, { bracing: 'struts' } ).plan.type, 'struts' );
	// Struts round an inside corner are still the engineer's.
	assert.equal( X.planExcavation( { depth: 6, method: 'shore', support: 'sheet-piles', bracing: 'struts', points: L } ).plan.type, 'design' );

} );

// The least distance between two segments on plan.
function segmentGap( [ a, b ], [ c, d ] ) {

	const point = ( p, [ q, r ] ) => {

		const [ dx, dy ] = [ r[ 0 ] - q[ 0 ], r[ 1 ] - q[ 1 ] ];
		const t = Math.max( 0, Math.min( 1, ( ( p[ 0 ] - q[ 0 ] ) * dx + ( p[ 1 ] - q[ 1 ] ) * dy ) / ( dx * dx + dy * dy ) ) );
		return Math.hypot( p[ 0 ] - q[ 0 ] - t * dx, p[ 1 ] - q[ 1 ] - t * dy );

	};
	const side = ( p, q, r ) => ( q[ 0 ] - p[ 0 ] ) * ( r[ 1 ] - p[ 1 ] ) - ( q[ 1 ] - p[ 1 ] ) * ( r[ 0 ] - p[ 0 ] );
	if ( side( a, b, c ) * side( a, b, d ) < 0 && side( c, d, a ) * side( c, d, b ) < 0 ) return 0;
	return Math.min( point( a, [ c, d ] ), point( b, [ c, d ] ), point( c, [ a, b ] ), point( d, [ a, b ] ) );

}

test( 'no room for tiebacks: struts across if narrow, else rakers; and the reach note', () => {

	const at = ( width, extra ) => X.planExcavation( { width, length: 30, depth: 8.5, support: 'sheet-piles', bracing: 'auto', outline: 'floor', ...extra } );
	// 10 m wide, tiebacks asked for, none on sides 2 and 4 (8.4 m apart between W610 walers): struts
	// across them; sides 1 and 3 tied back.
	const narrow = at( 10, { bracing: 'tiebacks', noTiebacks: '2, 4' } );
	assert.deepEqual( narrow.plan.sideTypes, { 1: 'tiebacks', 2: 'struts', 3: 'tiebacks', 4: 'struts' } );
	assert.deepEqual( narrow.plan.fallback, { 2: 'struts', 4: 'struts' } );
	assert.ok( Math.abs( narrow.plan.struts.span - 8.4 ) < 1e-9 );
	assert.ok( narrow.plan.members.some( m => m.type === 'tieback' && m.side === 1 ) );
	// The owner's 20 m: too wide to strut, so rakers on 2 and 4.
	const wide = at( 20, { noTiebacks: '2, 4' } );
	assert.deepEqual( wide.plan.sideTypes, { 1: 'tiebacks', 2: 'rakers', 3: 'tiebacks', 4: 'rakers' } );
	assert.deepEqual( wide.plan.fallback, { 2: 'rakers', 4: 'rakers' } );
	assert.ok( ! wide.plan.members.some( m => m.type === 'strut' ) );
	// None at all: rakers all round, as wide pits had before.
	const none = at( 20, { noTiebacks: 'all' } );
	assert.ok( Object.values( none.plan.sideTypes ).every( t => t === 'rakers' ) );
	assert.equal( none.plan.members.filter( m => m.type === 'tieback' ).length, 0 );
	// Kept as text like the levels, and left out of a save when empty.
	assert.equal( X.normaliseExcavation( { noTiebacks: ' 4;2, 2, 9, x ' } ).noTiebacks, '2, 4' );
	assert.equal( X.normaliseExcavation( { noTiebacks: ' ALL ' } ).noTiebacks, 'all' );
	assert.equal( X.normaliseExcavation( {} ).noTiebacks, '' );
	assert.equal( X.sidesText( '1, 5, 3', 4 ), '1, 3' );
	assert.ok( ! ( 'noTiebacks' in X.saveExcavation( X.normaliseExcavation( { width: 20 } ) ) ) );
	assert.equal( X.saveExcavation( X.normaliseExcavation( { noTiebacks: '4, 2' } ) ).noTiebacks, '2, 4' );
	// The reach, in whole metres: one note for the sides whose tiebacks reach as far, not one each.
	const owner = at( 20 );
	const notes = owner.flags.filter( f => f.id.startsWith( 'tieback-reach' ) );
	assert.equal( notes.length, 1 );
	assert.equal( notes[ 0 ].id, 'tieback-reach-1' );
	assert.equal( notes[ 0 ].level, 'note' );
	assert.ok( notes[ 0 ].text.startsWith( `All four sides: tiebacks reach about ${ Math.round( owner.plan.anchors[ 1 ].behind ) } m behind the walls.` ), notes[ 0 ].text );
	for ( const n of [ 1, 2, 3, 4 ] ) assert.equal( owner.plan.anchors[ n ].behind, owner.plan.anchors[ n ].reach );
	assert.ok( Math.abs( owner.plan.anchors[ 1 ].behind - 12.8 ) < 0.1, `${ owner.plan.anchors[ 1 ].behind }` );
	const wideNotes = wide.flags.filter( f => f.id.startsWith( 'tieback-reach' ) );
	assert.deepEqual( wideNotes.map( f => f.id ), [ 'tieback-reach-1' ] );
	assert.ok( wideNotes[ 0 ].text.startsWith( 'Sides 1 and 3: tiebacks reach' ), wideNotes[ 0 ].text );
	// Reaching different distances (one side's tiebacks set lower by its levels? no: a shallower
	// side can't be had in a rectangle), so a shaped pit's edges, grouped by the metre.
	const ell = X.planExcavation( { points: [ [ - 15, - 10 ], [ 15, - 10 ], [ 15, 0 ], [ 0, 0 ], [ 0, 10 ], [ - 15, 10 ] ], depth: 8.5, support: 'sheet-piles', bracing: 'auto', outline: 'floor' } );
	const ellNotes = ell.flags.filter( f => f.id.startsWith( 'tieback-reach' ) );
	assert.ok( ellNotes.length >= 1 && ellNotes.length < Object.keys( ell.plan.anchors ).length, ellNotes.map( f => f.text ).join( '\n' ) );
	const metres = new Set( Object.values( ell.plan.anchors ).filter( a => a.rows.length ).map( a => Math.round( a.behind ) ) );
	assert.equal( ellNotes.length, metres.size );
	// Tiebacks in soil C (the default) or bonded below the groundwater: their bond in competent
	// ground, and every one tested; in hard soil above the water, no such note.
	assert.match( owner.flags.find( f => f.id === 'tieback-ground' ).text, /^Tiebacks in soil C \(soft, sandy, filled or loose\)(, bonded below the groundwater)?: their bond zones have to be in competent ground.*proof-tested and creep-tested \(PTI\)/ );
	assert.ok( ! at( 20, { soil: 'A', groundwater: 30 } ).flags.some( f => f.id === 'tieback-ground' ) );
	assert.match( at( 20, { soil: 'A', groundwater: 3 } ).flags.find( f => f.id === 'tieback-ground' ).text, /^Tiebacks bonded below the groundwater:/ );
	assert.ok( ! at( 10, { bracing: 'struts' } ).flags.some( f => f.id === 'tieback-ground' ) );

} );

test( 'the walers\' size is the plan\'s, and the section draws them so', () => {

	// Tiebacks 2.4 m apart, the first shoring's waler: W360s. Struts 6 m apart: W610s.
	assert.deepEqual( X.planExcavation( { width: 20, length: 30, depth: 8.5, support: 'sheet-piles', bracing: 'auto', outline: 'floor' } ).plan.waler, { size: 'W360', depth: 0.36 } );
	assert.deepEqual( X.planExcavation( { width: 12, length: 12, depth: 5, slope: 1, support: 'sheet-piles' } ).plan.waler, { size: 'W360', depth: 0.36 } );
	const strutted = X.planExcavation( { width: 10, length: 30, depth: 8, support: 'sheet-piles', bracing: 'auto', outline: 'floor' } );
	assert.deepEqual( strutted.plan.waler, { size: 'W610', depth: 0.61 } );
	// Across the pit: the walers cut on sides 2 and 4, 0.61 m deep from the sheets' face (0.19 in
	// from the outline at u = ±5).
	const drawing = sectionDrawing( strutted, { along: false, at: 0 } );
	const walers = drawing.fills.filter( f => f.member === 'waler' );
	assert.equal( walers.length, 2 * strutted.plan.levels.length );
	for ( const w of walers ) {

		const xs = w.points.map( p => Math.abs( p[ 0 ] ) );
		assert.ok( Math.abs( Math.max( ...xs ) - ( 5 - 0.19 ) ) < 1e-9 && Math.abs( Math.min( ...xs ) - ( 5 - 0.19 - 0.61 ) ) < 1e-9, JSON.stringify( w.points ) );

	}

	assert.match( Object.fromEntries( quantityRows( strutted ) ).Walers, / m \(W610\)$/ );

} );

test( 'rakers reach the floor at their angle; tiebacks run past the active wedge', () => {

	const r = X.planExcavation( { width: 30, length: 40, depth: 8, support: 'sheet-piles', bracing: 'rakers', levels: '2, 5', rakerAngle: 45, outline: 'floor' } );
	const rakers = r.plan.members.filter( m => m.type === 'raker' );
	for ( const m of rakers ) {

		const run = Math.hypot( m.b[ 0 ] - m.a[ 0 ], m.b[ 2 ] - m.a[ 2 ] );
		assert.ok( Math.abs( run - ( m.a[ 1 ] - m.b[ 1 ] ) ) < 1e-9, '45 degrees' );
		assert.equal( m.b[ 1 ], - 8 );

	}

	assert.equal( r.plan.members.filter( m => m.type === 'kicker' ).length, rakers.length );
	assert.ok( Math.abs( r.plan.rakers[ 1 ].rows[ 0 ].reach - 6 ) < 1e-12 );

	// The research's worked example: H = 10 m, top row 1.5 m down, the wedge rising at 61° from the
	// foot of the wall: 6.25 m free at 15° and 6.17 m at 20° with the head on the wall. Here the
	// head is on the waler's face, 0.36 m in front of it, so the tendon crosses the wedge further
	// out: ( 8.5 + 0.36 tan 61° ) / ( tan 61° + tan θ ), then 2 m (0.2 H) more.
	const DEG = Math.PI / 180;
	const freeAt = angle => ( 8.5 + X.WALER_DEPTH * Math.tan( 61 * DEG ) ) / ( Math.tan( 61 * DEG ) + Math.tan( angle * DEG ) ) / Math.cos( angle * DEG ) + 2;
	const anchors = angle => X.planExcavation( { width: 30, length: 40, depth: 10, support: 'secant-piles', bracing: 'tiebacks', levels: '1.5, 5', anchorAngle: angle, outline: 'floor' } );
	const at15 = anchors( 15 );
	const row15 = at15.plan.anchors[ 1 ].rows[ 0 ];
	assert.ok( Math.abs( row15.free - freeAt( 15 ) ) < 1e-9 && Math.abs( row15.free - 6.57 ) < 0.01, `free ${ row15.free }` );
	assert.ok( Math.abs( ( row15.free + row15.bond ) * Math.cos( 15 * DEG ) - 15.04 ) < 0.01 );
	assert.ok( row15.bondCentre < 4.5 );
	assert.ok( at15.flags.some( f => f.id === 'anchor-cover-1' ) );
	const at20 = anchors( 20 );
	const row20 = at20.plan.anchors[ 1 ].rows[ 0 ];
	assert.ok( Math.abs( row20.free - freeAt( 20 ) ) < 1e-9 && Math.abs( row20.free - 6.49 ) < 0.01, `free ${ row20.free }` );
	assert.ok( Math.abs( row20.bondCentre - ( 1.5 + ( row20.free + 4.5 ) * Math.sin( 20 * DEG ) ) ) < 1e-9 && Math.abs( row20.bondCentre - 5.26 ) < 0.01, `bond centre ${ row20.bondCentre }` );
	assert.ok( ! at20.flags.some( f => f.id.startsWith( 'anchor-cover' ) ) );
	// Never under 4.5 m free; the tendon goes out behind the wall and down.
	for ( const m of at20.plan.members.filter( t => t.type === 'tieback' ) ) {

		assert.ok( m.free >= 4.5 );
		assert.ok( Math.abs( m.length - ( m.free + m.bond ) ) < 1e-9 );
		assert.ok( m.b[ 1 ] < m.a[ 1 ] );

	}

	// Side 1 (front, +v, so -z) anchors run towards -z; their zone is behind the front edge.
	const front = at20.plan.members.find( m => m.type === 'tieback' && m.side === 1 );
	assert.ok( front.b[ 2 ] < front.a[ 2 ] );
	const zone = at20.quantities.zones.anchors.find( z => z.side === 1 );
	assert.ok( zone.polygon.every( ( [ , v ] ) => v >= 20 - 1e-9 ) && zone.polygon.some( ( [ , v ] ) => v > 20 + 12 ) );

} );

test( 'mixed walls: struts need a wall opposite, else rakers; walers stop at the slopes', () => {

	// Walls on sides 2 and 4, slopes on 1 and 3: struts across between the walls.
	const pair = X.planExcavation( { width: 12, length: 20, depth: 7, outline: 'floor', method: 'sides', side1: 'slope', side2: 'sheet-piles', side3: 'slope', side4: 'soldier-piles', slope: 1, bracing: 'struts' } );
	assert.deepEqual( pair.plan.struts.across, [ 2, 4 ] );
	// Between W610 walers (struts 6 m apart).
	assert.ok( Math.abs( pair.plan.struts.span - ( 12 - ( 0.19 + 0.61 ) - ( 0.15 + 0.61 ) ) ) < 1e-9 );
	assert.equal( pair.plan.members.filter( m => m.type === 'corner' ).length, 0 );
	// No corner braces, so the struts start 1.5 m from the floor's ends: 4 along its 20 m.
	assert.equal( pair.plan.struts.positions.length, 4 );
	assert.ok( Math.abs( pair.plan.struts.positions[ 0 ] - ( - 10 + 1.5 ) ) < 1e-9 );
	// The wall runs on into the slopes' wings; the waler at z only as far as the slope is below z.
	const side2 = pair.geom.sides[ 1 ];
	assert.equal( side2.length, 20 + 2 * 7 );
	const waler = pair.plan.members.find( m => m.type === 'waler' && m.side === 2 && m.level === 0 );
	const z = pair.plan.levels[ 0 ];
	assert.ok( Math.abs( waler.length - ( 20 + 2 * ( 7 - z ) ) ) < 1e-9, `${ waler.length }` );
	// A single wall: nothing to strut against.
	const one = X.planExcavation( { width: 12, length: 20, depth: 7, outline: 'floor', method: 'sides', side1: 'sheet-piles', bracing: 'struts' } );
	assert.deepEqual( one.plan.sideTypes, { 1: 'rakers' } );
	assert.ok( one.flags.some( f => f.id === 'no-strut-1' ) );
	// Three walls: the end between the strutted pair is braced at its corners.
	const three = X.planExcavation( { width: 12, length: 20, depth: 7, outline: 'floor', method: 'sides', side1: 'sheet-piles', side2: 'sheet-piles', side4: 'sheet-piles', bracing: 'struts' } );
	assert.deepEqual( three.plan.sideTypes, { 1: 'struts', 2: 'struts', 4: 'struts' } );
	assert.equal( three.plan.members.filter( m => m.type === 'corner' ).length, 2 * three.plan.levels.length );
	// Piles: a closed ring shares its corners; open walls have one more each end... in halves.
	const q = three.quantities;
	assert.equal( q.walls.length, 3 );
	assert.equal( q.piles[ 'sheet-piles' ], q.walls.reduce( ( n, w ) => n + w.sheets, 0 ) );
	// A lone wall between two 1 : 1 slopes, 3 m deep, runs 3 m on into each slope's wing.
	const soldiers = X.planExcavation( { width: 12, length: 24, depth: 3, outline: 'floor', method: 'sides', side2: 'soldier-piles' } ).quantities;
	assert.equal( soldiers.walls[ 0 ].length, 30 );
	assert.equal( soldiers.piles[ 'soldier-piles' ], Math.ceil( 30 / 2.4 - 0.01 ) + 1 );

} );

// --- stages ----------------------------------------------------------------------------------------

test( 'stages: walls in, each lift dug 0.6 m below its level, then the level, then the floor', () => {

	const d = X.planExcavation( { width: 10, length: 20, depth: 8, support: 'sheet-piles', bracing: 'struts', levels: '1.5, 4.5', outline: 'floor' } );
	assert.deepEqual( d.stages.map( s => [ s.dig, s.installed ] ), [ [ 0, 0 ], [ 2.1, 0 ], [ 2.1, 1 ], [ 5.1, 1 ], [ 5.1, 2 ], [ 8, 2 ] ] );
	assert.equal( d.stages[ 0 ].label, 'Walls in, nothing dug yet' );
	assert.equal( d.stages[ 2 ].label, 'Level 1 (1.5 m): walers and struts in' );
	assert.equal( d.stage.index, 5 );
	const at = X.planExcavation( { ...d.params, stage: 3 } );
	assert.equal( at.stage.dig, 5.1 );
	// The terrain digs the stage: cut to its depth, the rest of the design as finished.
	const geom = X.geometryAtStage( at.geom, at.plan, at.stage );
	assert.equal( X.depthAt( geom, 0, 0, at.stage.dig ), 5.1 );
	assert.ok( Math.abs( X.cutVolume( geom, at.stage.dig ) - 10 * 20 * 5.1 ) < 1e-9 );
	// Close levels: a lift stops at the next level.
	const close = X.planExcavation( { ...d.params, levels: '1.5, 1.9' } );
	assert.equal( close.stages[ 1 ].dig, 1.9 );
	// Sloped pits: before and after.
	assert.deepEqual( X.planExcavation( { width: 10, length: 10, depth: 3 } ).stages.map( s => s.dig ), [ 0, 3 ] );

} );

test( 'stages with rakers leave a berm until each level is in', () => {

	const d = X.planExcavation( { width: 30, length: 40, depth: 8, support: 'sheet-piles', bracing: 'rakers', levels: '2, 5', outline: 'floor' } );
	assert.deepEqual( d.stages.map( s => [ s.dig, s.installed, s.berm ] ), [ [ 0, 0, null ], [ 2.6, 0, null ], [ 8, 0, 2.6 ], [ 8, 1, 2.6 ], [ 8, 1, 5.6 ], [ 8, 2, 5.6 ], [ 8, 2, null ] ] );
	const stage = d.stages[ 2 ];
	const geom = X.geometryAtStage( d.geom, d.plan, stage );
	assert.ok( geom.sides.every( s => s.profile === 'berm' ) );
	// At the wall, the berm's top; 1 m in, a metre deeper (45 degrees); the middle at the floor.
	assert.ok( Math.abs( X.depthAt( geom, 0, 20 - 1, 8 ) - 3.6 ) < 1e-9 );
	assert.equal( X.depthAt( geom, 0, 0, 8 ), 8 );
	const exact = X.cutVolume( geom, 8 );
	assert.ok( Math.abs( integrate( geom, 8, 0.1 ) - exact ) / exact < 0.003 );
	assert.ok( exact < 30 * 40 * 8 );
	assert.ok( d.flags.some( f => f.id === 'berm' ) );

} );

// --- quantities and flags ----------------------------------------------------------------------------

test( 'quantities: walls, piles, members and zones', () => {

	const d = X.planExcavation( { width: 12, length: 12, depth: 5, slope: 1, support: 'sheet-piles' } );
	const q = d.quantities;
	assert.equal( q.volume, 720 );
	assert.equal( q.wallArea, 240 );
	assert.equal( q.piles[ 'sheet-piles' ], 80 );
	assert.equal( q.struts.count, 2 );
	assert.equal( q.corners, 4 );
	assert.deepEqual( q.zones.cut, [ [ - 6, - 6 ], [ 6, - 6 ], [ 6, 6 ], [ - 6, 6 ] ] );
	assert.deepEqual( q.zones.spoil[ 2 ], [ 7.2, 7.2 ] );
	assert.deepEqual( q.zones.adjacent[ 2 ], [ 11, 11 ] );
	const soldier = X.planExcavation( { width: 12, length: 12, depth: 5, support: 'soldier-piles' } ).quantities;
	// shoring.js: 5 bays a wall, 20 piles, lagging round the perimeter to 0.3 m out of the ground.
	assert.equal( soldier.piles[ 'soldier-piles' ], 20 );
	assert.ok( Math.abs( soldier.walls.reduce( ( a, w ) => a + w.lagging, 0 ) - 48 * 5.3 ) < 1e-9 );
	const secant = X.planExcavation( { width: 20, length: 20, depth: 6, support: 'secant-piles', bracing: 'auto', outline: 'floor' } ).quantities;
	assert.equal( secant.piles[ 'secant-piles' ], 4 * Math.ceil( 20 / 0.73 - 0.01 ) );

} );

test( 'flags: WorkSafeBC, soil, water, walls and their support', () => {

	const ids = p => X.planExcavation( p ).flags.map( f => f.id );
	// The old note for unsupported pits steeper than 3 : 4, and none at 1.5 : 1 in type C.
	assert.ok( ids( { width: 3, length: 20, depth: 3, slope: 0.5, groundwater: 50 } ).includes( 'too-steep' ) );
	assert.deepEqual( ids( { width: 10, length: 20, depth: 3, slope: 1.5, groundwater: 50, outline: 'floor' } ), [] );
	assert.ok( ids( { width: 10, length: 20, depth: 3, slope: 1, groundwater: 50 } ).includes( 'steeper-than-soil' ) );
	assert.ok( ! ids( { width: 10, length: 20, depth: 3, slope: 1, soil: 'B', groundwater: 50 } ).includes( 'steeper-than-soil' ) );
	assert.deepEqual( ids( { width: 10, length: 20, depth: 7, slope: 1.5, groundwater: 50, outline: 'floor' } ), [ 'deep-slope', 'over-6m' ] );
	// With the rectangle as the top, 1.5 : 1 sides 3 m down leave a floor 1 m wide: a trench.
	assert.deepEqual( ids( { width: 10, length: 20, depth: 3, slope: 1.5, groundwater: 50 } ), [ 'access' ] );
	// Benches in fill, a trench's access, groundwater, pervious walls, cantilevers.
	assert.ok( ids( { width: 3, length: 20, depth: 3, method: 'bench', groundwater: 50 } ).includes( 'bench-soil' ) );
	assert.ok( ids( { width: 3, length: 20, depth: 3, slope: 1.5, groundwater: 50, outline: 'floor' } ).includes( 'access' ) );
	assert.ok( ids( { width: 10, length: 20, depth: 3, slope: 1.5 } ).includes( 'groundwater' ) );
	assert.ok( ids( { width: 10, length: 20, depth: 3, support: 'soldier-piles' } ).includes( 'pervious-1' ) );
	assert.ok( ! ids( { width: 10, length: 20, depth: 3, support: 'sheet-piles' } ).some( id => id.startsWith( 'pervious' ) ) );
	assert.ok( ids( { width: 10, length: 20, depth: 6, support: 'sheet-piles', bracing: 'none', groundwater: 50 } ).includes( 'cantilever' ) );
	assert.equal( X.planExcavation( { width: 10, length: 20, depth: 6, support: 'sheet-piles', bracing: 'none' } ).flags.find( f => f.id === 'cantilever' ).level, 'stop' );
	assert.ok( ids( { width: 3, length: 20, depth: 3, support: 'hydraulic' } ).includes( 'hydraulic-soil' ) );
	assert.ok( ids( { width: 10, length: 20, depth: 15, support: 'secant-piles', bracing: 'auto' } ).includes( 'secant-toe' ) );
	for ( const flag of X.planExcavation( { width: 10, length: 20, depth: 8, method: 'bench' } ).flags ) {

		assert.ok( [ 'stop', 'warn', 'note' ].includes( flag.level ) && flag.text && flag.source, flag.id );

	}

} );

test( 'benches: narrow, tall or wide ones are flagged at the level the regulation calls for', () => {

	const flag = ( p, id ) => X.planExcavation( { outline: 'floor', method: 'bench', groundwater: 50, ...p } ).flags.find( f => f.id === id );
	// Equal benches 1.2 m wide on 1.2 m risers put the second riser's top 1.2 m out at 2.4 m up,
	// inside the 3H:4V line (1.8 m out): no case of Figure 20-2 allows it.
	const narrow = flag( { width: 3, length: 30, depth: 3.6, soil: 'A', benchWidth: 1.2 }, 'bench-width' );
	assert.equal( narrow.level, 'warn' );
	assert.match( narrow.text, /^Benches 1\.2 m wide on 1\.2 m risers come inside Figure 20-2's 3H:4V line: make them 1\.5 times the riser, 1\.8 m/ );
	assert.equal( flag( { width: 3, length: 30, depth: 3.6, soil: 'A', benchWidth: 1.79 }, 'bench-width' )?.level, 'warn' );
	assert.equal( flag( { width: 3, length: 30, depth: 3.6, soil: 'A', benchWidth: 1.8 }, 'bench-width' ), undefined );
	// One 3 m riser, or two of 2.5 m: unsupported vertical faces over 1.2 m, as a stop.
	const tall = flag( { width: 10, length: 20, depth: 3, soil: 'A', benchHeight: 3 }, 'bench-height' );
	assert.equal( tall.level, 'stop' );
	assert.match( tall.text, /^Unsupported vertical risers 3 m high, over 1\.2 m: slope, bench \(1\.2 m at most\) or shore them before anyone goes in\.$/ );
	assert.equal( flag( { width: 10, length: 20, depth: 5, soil: 'A', benchHeight: 2.5 }, 'bench-height' ).level, 'stop' );
	// Over 3.7 m wide, Figure 20-2 doesn't apply: a warning, not a note.
	assert.equal( flag( { width: 10, length: 30, depth: 3.6, soil: 'A' }, 'bench-wide' ).level, 'warn' );
	assert.equal( flag( { width: 3, length: 30, depth: 3.6, soil: 'A' }, 'bench-wide' ), undefined );

} );

test( 'flags say who writes the instructions, and when the groundwater is only assumed', () => {

	const flags = p => X.planExcavation( p ).flags;
	// Deeper than 6 m: sloped sides a QRP's, benches a professional engineer's.
	const sloped = flags( { width: 20, length: 30, depth: 8, outline: 'floor', slopeBy: 'soil', soil: 'C', groundwater: 50 } ).find( f => f.id === 'deep-slope' );
	assert.match( sloped.text, /QRP's written instructions \(20\.78\(1\)\(a\), 20\.81\(1\)\(a\)\)/ );
	assert.doesNotMatch( sloped.text, /engineer/ );
	const mixed = flags( { width: 20, length: 30, depth: 8, outline: 'floor', method: 'sides', side1: 'bench', soil: 'A', groundwater: 50 } ).find( f => f.id === 'deep-slope' );
	assert.match( mixed.text, /slopes on sides 2, 3, 4 to a QRP's .*; the benches on side 1 a professional engineer's design/ );
	// Wet ground with support: a PE's.
	assert.match( flags( { width: 10, length: 20, depth: 3, soil: 'wet', support: 'sheet-piles' } ).find( f => f.id === 'wet' ).text, /a PE's with support/ );
	// The 2 m default is an assumption; a level set from site data isn't.
	assert.match( flags( { width: 12, length: 20, depth: 2.5, outline: 'floor' } ).find( f => f.id === 'groundwater' ).text, /^Floor 0\.5 m below the groundwater \(assumed 2 m down: set it from site data\)/ );
	assert.match( flags( { width: 12, length: 20, depth: 2.5, outline: 'floor', groundwater: 1.5 } ).find( f => f.id === 'groundwater' ).text, /^Floor 1 m below the groundwater \(1\.5 m down\):/ );
	assert.equal( flags( { width: 10, length: 20, depth: 3, support: 'sheet-piles' } ).find( f => f.id === 'engineered' ).source, 'WorkSafeBC 20.81(1)(d), G20.81' );

} );

test( 'the comparison says when stepping isn\'t a fair way to compare', () => {

	const text = p => X.comparisonText( X.compareMethods( X.normaliseExcavation( { width: 12, length: 20, depth: 4, outline: 'floor', slopeBy: 'soil', ...p } ) ) );
	assert.match( text( { soil: 'C' } ), /^Stepped \(not for soil C: benching shown for hard soil only; over 3\.7 m wide: a QRP's design\) instead: 258 m³ less cut/ );
	assert.match( text( { soil: 'A', width: 3 } ), /^Stepped instead: / );
	assert.match( text( { soil: 'wet', width: 3 } ), /^Stepped \(not for soil C, wet: benching shown for hard soil only\) instead: / );

} );

test( 'a cut 1.2 m deep or less isn\'t a trench: spoil 1.2 m back', () => {

	const shallow = X.planExcavation( { width: 1, length: 20, depth: 1, outline: 'floor', slopeBy: 'custom', slope: 0 } ).quantities;
	assert.equal( shallow.trench, false );
	assert.deepEqual( shallow.zones.spoil[ 0 ], [ - 0.5 - 1.2, - 10 - 1.2 ] );
	assert.equal( X.planExcavation( { width: 1, length: 20, depth: 1.5, outline: 'floor', slopeBy: 'custom', slope: 0 } ).quantities.trench, true );
	// A V-cut is as deep as where its sides meet.
	const vee = X.planExcavation( { width: 2, length: 20, depth: 3, slope: 1 } ).quantities;
	assert.equal( vee.floor, null );
	assert.equal( vee.trench, X.planExcavation( { width: 2, length: 20, depth: 3, slope: 1 } ).quantities.meets > 1.2 );

} );

test( 'lagging only where the face is dug, and spoil beside shoring is in its band', () => {

	// Soldier piles on side 2 between 1.5 : 1 slopes: the wall runs 6 m into each slope's wing,
	// where the slope's soil stands in front of it.
	const d = X.planExcavation( { width: 10, length: 20, depth: 4, outline: 'floor', method: 'sides', side2: 'soldier-piles', slopeBy: 'soil', soil: 'C' } );
	const [ wall ] = d.quantities.walls;
	assert.equal( wall.length, 32 );
	assert.ok( Math.abs( wall.area - 104 ) < 1e-9 );
	assert.ok( Math.abs( wall.lagging - ( 104 + 0.3 * 32 ) ) < 1e-9 );
	assert.match( planShoring( d.params ).summary, /, 114 m² of timber lagging \(8\.5 m³\)/ );
	// The band behind side 2 its load comes from, the depth out from its line.
	const [ band ] = d.quantities.zones.shored;
	assert.equal( band.side, 2 );
	assert.ok( band.polygon.every( ( [ u ] ) => u >= 5 - 1e-9 && u <= 9 + 1e-9 ) );

} );

test( 'typed levels come back the same when normalised again', () => {

	for ( const levels of [ '2, 2.31', '0.21, 2', '4.5, 4.8', '2, 2.3', '1.5, 4.5, 7.52', ' 4.5;1.5 , 1.6, x, 7.52 , -2' ] ) {

		const once = X.normaliseExcavation( { levels } );
		assert.deepEqual( X.normaliseExcavation( X.saveExcavation( once ) ), once, levels );

	}

	assert.equal( X.normaliseExcavation( { levels: '2, 2.3' } ).levels, '2, 2.3' );
	assert.equal( X.normaliseExcavation( { levels: '4.5, 4.8' } ).levels, '4.5, 4.8' );

} );

test( 'raker berms never dig deeper than the finished pit, beside slopes and benches too', () => {

	const pits = [
		{ width: 20, length: 30, depth: 8, outline: 'floor', method: 'sides', side1: 'sheet-piles', side2: 'sheet-piles', side3: 'slope', side4: 'slope', slopeBy: 'soil', soil: 'B', bracing: 'rakers' },
		{ width: 14, length: 18, depth: 6, outline: 'floor', method: 'sides', side1: 'soldier-piles', side2: 'bench', side3: 'secant-piles', side4: 'slope', soil: 'A', bracing: 'rakers' },
		{ width: 30, length: 40, depth: 8, support: 'sheet-piles', bracing: 'rakers', levels: '2, 5', outline: 'floor' },
	];
	for ( const p of pits ) {

		const d = X.planExcavation( p );
		const finished = d.geom;
		const [ front, right, back, left ] = finished.sides;
		let checked = 0;
		for ( const stage of d.stages.filter( s => s.berm !== null ) ) {

			const geom = X.geometryAtStage( finished, d.plan, stage );
			for ( let u = - left.top - 1; u <= right.top + 1; u += 0.25 ) {

				for ( let v = - back.top - 1; v <= front.top + 1; v += 0.25 ) {

					const now = X.depthAt( geom, u, v, stage.dig );
					const end = X.depthAt( finished, u, v, finished.depth );
					assert.ok( now <= end + 1e-9, `${ JSON.stringify( p ) } stage ${ stage.label } at ${ u }, ${ v }: ${ now } > ${ end }` );
					checked ++;

				}

			}

		}

		assert.ok( checked > 1000 );

	}

} );

test( 'walls too close for walers: struts face to face, and a warning', () => {

	const d = X.planExcavation( { width: 1, length: 12, depth: 5, outline: 'floor', support: 'sheet-piles', bracing: 'auto' } );
	assert.equal( d.plan.type, 'struts' );
	assert.equal( d.plan.struts.direct, true );
	assert.ok( Math.abs( d.plan.struts.span - ( 1 - 2 * 0.19 ) ) < 1e-9 );
	assert.ok( d.plan.members.filter( m => m.type === 'strut' ).every( m => m.length > 0.6 ) );
	// No walers on the strutted walls, so nothing overlaps across the pit.
	assert.ok( ! d.plan.members.some( m => m.type === 'waler' && d.plan.struts.across.includes( m.side ) ) );
	assert.ok( d.flags.some( f => f.id === 'too-narrow' && f.level === 'warn' ) );
	assert.match( planShoring( d.params ).levels, /struts 0\.6 m long/ );
	// Wide enough: walers and struts as before.
	const wide = X.planExcavation( { width: 2, length: 12, depth: 5, outline: 'floor', support: 'sheet-piles', bracing: 'auto' } );
	assert.equal( wide.plan.struts.direct, false );
	assert.ok( ! wide.flags.some( f => f.id === 'too-narrow' ) );

} );

test( 'the design is worked out once for each set of params', () => {

	const a = X.planExcavation( { width: 10, length: 12, depth: 3 } );
	assert.equal( X.planExcavation( { width: 10, length: 12, depth: 3, slope: 1 } ), a );
	assert.notEqual( X.planExcavation( { width: 10, length: 12, depth: 3.5 } ), a );

} );

// --- any shape, by its points ------------------------------------------------------------------------

// The pit's cut over a grid every `step` m across `bounds` (cutBounds' half sizes and margin).
function gridOver( b, step, visit ) {

	for ( let u = - b.hw - b.margin; u <= b.hw + b.margin + 1e-9; u += step ) for ( let v = - b.hl - b.margin; v <= b.hl + b.margin + 1e-9; v += step ) visit( u, v );

}

test( 'a pit drawn by points: a square digs exactly as the rectangle', () => {

	const square = [ [ - 5, - 3 ], [ 5, - 3 ], [ 5, 3 ], [ - 5, 3 ] ];
	for ( const extra of [ {}, { method: 'bench' }, { outline: 'floor' }, { method: 'bench', outline: 'floor' } ] ) {

		const base = { width: 10, length: 6, depth: 3, slope: 1, outline: 'top', ...extra };
		const rect = X.excavationGeometry( X.normaliseExcavation( base ) );
		const poly = X.excavationGeometry( X.normaliseExcavation( { ...base, points: square } ) );
		assert.equal( poly.polygon, true );
		assert.equal( rect.polygon, undefined );
		const b = X.cutBounds( rect );
		assert.deepEqual( X.cutBounds( poly ), b, JSON.stringify( extra ) );
		// The outline drawn: the top, or the floor.
		const [ hu, hv ] = [ 5, 3 ];
		let compared = 0;
		for ( const cap of [ 3, 1.3 ] ) {

			gridOver( b, 0.5, ( u, v ) => {

				const r = X.depthAt( rect, u, v, cap );
				const p = X.depthAt( poly, u, v, cap );
				// Inside the outline drawn, and out from it square to an edge, the nearest edge is the
				// rectangle's nearest side. Diagonally out from a corner the rectangle's half-planes
				// meet on a hip, while a polygon's slope goes round the corner (as the spec has it), so
				// there it's only lower.
				const edgeways = Math.abs( u ) <= hu + 1e-9 || Math.abs( v ) <= hv + 1e-9;
				if ( edgeways ) {

					if ( r === - Infinity || p === - Infinity ) assert.equal( p, r, `${ JSON.stringify( extra ) } at ${ u }, ${ v }` );
					else assert.ok( Math.abs( p - r ) <= 1e-9, `${ JSON.stringify( extra ) } at ${ u }, ${ v }: ${ p } by points, ${ r } as a rectangle` );
					compared ++;

				} else assert.ok( p <= r + 1e-9, `${ JSON.stringify( extra ) } at ${ u }, ${ v }: ${ p } by points, deeper than ${ r }` );

			} );

		}

		assert.ok( compared > 500, `${ compared } points` );
		// The same volume; drawn by its floor, less the rectangle's four hip corners rounded to cones:
		// (1 - pi/4) s² of each corner's area at every depth, s out from the floor there.
		let a = X.cutVolume( rect );
		if ( base.outline === 'floor' ) {

			const dz = 1e-4;
			const profile = poly.profile;
			for ( let z = dz / 2; z < 3; z += dz ) a -= 4 * ( 1 - Math.PI / 4 ) * ( profile.run - X.runAt( profile, z ) ) ** 2 * dz;

		}

		const v = X.cutVolume( poly );
		assert.ok( Math.abs( v - a ) <= 0.01 * a, `${ JSON.stringify( extra ) }: ${ v } m³ by points, ${ a } m³ expected` );
		// The outlines are the rectangle's.
		const shape = X.outlines( rect );
		const outline = X.outlines( poly );
		const box = q => { const xs = q.map( c => c[ 0 ] ), ys = q.map( c => c[ 1 ] ); return { u0: Math.min( ...xs ), u1: Math.max( ...xs ), v0: Math.min( ...ys ), v1: Math.max( ...ys ) }; };
		for ( const key of [ 'u0', 'u1', 'v0', 'v1' ] ) {

			assert.ok( Math.abs( box( outline.top )[ key ] - shape.top[ key ] ) < 1e-6, `top ${ key }` );
			if ( shape.floor ) assert.ok( Math.abs( box( outline.floor )[ key ] - shape.floor[ key ] ) < 1e-6, `floor ${ key }` );
			else assert.equal( outline.floor, null );

		}

	}

} );

test( 'an L-shaped pit: the inside corner is a rounded slope', () => {

	const L = [ [ 0, 0 ], [ 10, 0 ], [ 10, 4 ], [ 4, 4 ], [ 4, 10 ], [ 0, 10 ] ];
	const geom = X.excavationGeometry( X.normaliseExcavation( { width: 10, length: 10, depth: 3, slope: 1, points: L } ) );
	// Along the bisector from the inside corner (4, 4) toward (2, 2), the depth only grows, until the
	// far sides are nearer than the corner (the arms are 4 m wide: their middle is 2 m in).
	let last = - Infinity;
	for ( let t = 0; t <= 1.6; t += 0.05 ) {

		const d = X.depthAt( geom, 4 - t / Math.SQRT2, 4 - t / Math.SQRT2, 3 );
		assert.ok( d >= last - 1e-12, `at ${ t } m: ${ d } after ${ last }` );
		assert.ok( Math.abs( d - Math.min( 3, t ) ) < 1e-9, `at ${ t } m: ${ d }` );
		last = d;

	}

	// Rounded: 1 m from the corner, all round the quarter facing it (where neither edge is nearer),
	// it's 1 m deep.
	for ( let a = 180; a <= 270; a += 7.5 ) {

		const rad = a * Math.PI / 180;
		const d = X.depthAt( geom, 4 + Math.cos( rad ), 4 + Math.sin( rad ), 3 );
		assert.ok( Math.abs( d - 1 ) < 1e-9, `${ a }°: ${ d }` );

	}

	// Cut everywhere inside the top.
	for ( let u = 0.05; u < 10; u += 0.1 ) for ( let v = 0.05; v < 10; v += 0.1 ) {

		if ( u > 4 && v > 4 ) continue;
		const d = X.depthAt( geom, u, v, 3 );
		assert.ok( d > 0 && Number.isFinite( d ), `${ u }, ${ v }: ${ d }` );

	}

	// The rest of the design works on it: no walls, nothing braced, and the numbers are numbers.
	const params = X.normaliseExcavation( { width: 10, length: 10, depth: 3, slope: 1, points: L } );
	const design = X.planExcavation( params );
	assert.equal( design.plan.walls.length, 0 );
	assert.equal( design.plan.members.length, 0 );
	assert.ok( design.quantities.volume > 0 );
	assert.ok( Math.abs( design.quantities.area - 64 ) < 1e-9 );
	assert.ok( Array.isArray( design.flags ) );
	const shape = X.outlines( geom );
	assert.equal( shape.top.length, 6 );
	assert.ok( Array.isArray( X.cross( geom, 1 ) ) );
	assert.ok( X.exposedArea( geom ) > 0 );
	const profile = X.profileAlong( geom, { at: 2 } );
	assert.ok( profile.some( p => p.depth !== null && p.depth > 1.9 ) );
	// It starts 3 m out, where the slope climbing past the rim stops.
	assert.ok( Math.abs( profile[ 0 ].depth + 3 ) < 1e-9 && profile[ 0 ].s === - 3 );
	// The volume, against a sum over a fine grid.
	let sum = 0;
	const step = 0.05;
	for ( let u = - 3 + step / 2; u < 13; u += step ) for ( let v = - 3 + step / 2; v < 13; v += step ) sum += Math.max( 0, X.depthAt( geom, u, v, 3 ) ) * step * step;
	assert.ok( Math.abs( X.cutVolume( geom ) - sum ) < 0.01 * sum, `${ X.cutVolume( geom ) } m³, ${ sum } m³ summed` );

} );

test( 'a polygon is a trench by its narrowest width, not the box round it', () => {

	// An L of floor 3 m wide in a 10 m box.
	const L = [ [ 0, 0 ], [ 10, 0 ], [ 10, 3 ], [ 3, 3 ], [ 3, 10 ], [ 0, 10 ] ];
	const narrow = X.planExcavation( { width: 10, length: 10, depth: 2, slope: 1, outline: 'floor', points: L } );
	assert.equal( narrow.quantities.trench, true );
	const wide = X.planExcavation( { width: 10, length: 10, depth: 2, slope: 1, outline: 'floor', points: L.map( ( [ e, n ] ) => [ e === 3 ? 5 : e, n === 3 ? 5 : n ] ) } );
	assert.equal( wide.quantities.trench, false );

} );

test( 'a polygon trench reads its typical width along its length, not its widest point', () => {

	// Drawn by the floor, 2 m deep, vertical sides. An L of arms 3.2 m wide and 20 m long is
	// 3.75 m across where the arms meet, but a trench all along: as the straight 3.2 m polygon and
	// the 3.2 x 20 m rectangle are.
	const vertical = { depth: 2, method: 'slope', slopeBy: 'custom', slope: 0, outline: 'floor' };
	const w = 3.2;
	const L = [ [ 0, 0 ], [ 20, 0 ], [ 20, w ], [ w, w ], [ w, 20 ], [ 0, 20 ] ];
	assert.equal( X.planExcavation( { ...vertical, points: L } ).quantities.trench, true );
	assert.ok( X.excavationFlags( X.normaliseExcavation( { ...vertical, points: L } ) ).some( f => /trench/i.test( f.text ) ) );
	assert.equal( X.planExcavation( { ...vertical, points: [ [ 0, 0 ], [ 20, 0 ], [ 20, w ], [ 0, w ] ] } ).quantities.trench, true );
	assert.equal( X.planExcavation( { ...vertical, width: w, length: 20 } ).quantities.trench, true );
	// A 14 m square is no trench.
	assert.equal( X.planExcavation( { ...vertical, points: [ [ 0, 0 ], [ 14, 0 ], [ 14, 14 ], [ 0, 14 ] ] } ).quantities.trench, false );

} );

test( 'what\'s placed in an L\'s notch isn\'t in its cut: polygon zones are their outlines, not boxes', () => {

	// An L of arms 3 m wide in a 10 m box, drawn by its floor with vertical sides 2 m deep: the
	// notch's corner is 4 m out from both arms, past the spoil set-back (0.6 m: a trench) and the
	// adjacent band (2 m).
	const L = [ [ 0, 0 ], [ 10, 0 ], [ 10, 3 ], [ 3, 3 ], [ 3, 10 ], [ 0, 10 ] ];
	const design = X.planExcavation( { depth: 2, method: 'slope', slopeBy: 'custom', slope: 0, outline: 'floor', points: L } );
	const state = { east: 100, north: 50, heading: 0 };
	const item = ( name, east, north, kind = 'item' ) => ( { name, kind, rect: rectFrame( 100 + east, 50 + north, 0, 0.5, 0.5 ) } );
	const conflicts = findConflicts( design, state, [ item( 'in the notch', 7, 7 ), item( 'in an arm', 1.5, 8 ), item( 'pile by the arm', 3.8, 8, 'stockpile' ) ], rectsOverlap );
	assert.deepEqual( conflicts.map( c => [ c.name, c.zone ] ), [ [ 'in an arm', 'cut' ], [ 'pile by the arm', 'spoil' ] ] );
	// Turned, the same.
	const turned = findConflicts( design, { ...state, heading: 90 }, [ { name: 'notch', kind: 'item', rect: rectFrame( 107, 43, 90, 0.5, 0.5 ) }, { name: 'arm', kind: 'item', rect: rectFrame( 108, 48.5, 90, 0.5, 0.5 ) } ], rectsOverlap );
	assert.deepEqual( turned.map( c => [ c.name, c.zone ] ), [ [ 'arm', 'cut' ] ] );

} );

test( 'too steep: a rectangle or a shaped pit can be sloped, benched or shored', () => {

	const vertical = { depth: 2, method: 'slope', slopeBy: 'custom', slope: 0 };
	const text = params => X.excavationFlags( X.normaliseExcavation( params ) ).find( f => f.id === 'too-steep' ).text;
	assert.match( text( { ...vertical, width: 10, length: 10 } ), /slope, bench or shore them before anyone goes in/ );
	const shaped = text( { ...vertical, points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ] ] } );
	assert.match( shaped, /Over 1\.2 m deep with the sides steeper .*: slope, bench or shore them before anyone goes in/ );

} );

test( 'points save and load; shored, or cut edge by edge', () => {

	const points = [ [ 0, 0 ], [ 12, 0 ], [ 12, 5 ], [ 4, 9 ] ];
	const params = X.normaliseExcavation( { width: 12, length: 9, depth: 2.5, slope: 1.5, points } );
	assert.deepEqual( params.points, points );
	const saved = X.saveExcavation( params );
	assert.deepEqual( saved.points, points );
	assert.deepEqual( X.normaliseExcavation( JSON.parse( JSON.stringify( saved ) ) ), params );
	// Shored: every edge a wall of the system, cut vertical; the edges aren't saved.
	for ( const p of [ { method: 'shore', support: 'sheet-piles' }, { support: 'soldier-piles' } ] ) {

		const shored = X.normaliseExcavation( { width: 12, length: 9, depth: 2.5, slope: 1.5, slopeBy: 'soil', ...p, points } );
		assert.equal( shored.method, 'shore', JSON.stringify( p ) );
		assert.equal( shored.support, p.support );
		assert.equal( shored.edges, null );
		assert.deepEqual( X.normaliseExcavation( shored ), shored );
		const geom = X.excavationGeometry( shored );
		assert.equal( geom.profile.profile, 'vertical' );
		assert.deepEqual( geom.edges.map( e => e.system ), Array( 4 ).fill( p.support ) );
		const kept = X.saveExcavation( shored );
		assert.ok( ! ( 'edges' in kept ) && ! ( 'method' in kept ) && kept.support === p.support );
		assert.deepEqual( X.normaliseExcavation( JSON.parse( JSON.stringify( kept ) ) ), shored );

	}

	// Cut edge by edge: the edges saved, padded with sloped ones to the points or cut short.
	const sides = X.normaliseExcavation( { width: 12, length: 9, depth: 2.5, method: 'sides', edges: [ 'secant-piles', 'bench' ], points } );
	assert.deepEqual( sides.edges, [ 'secant-piles', 'bench', 'slope', 'slope' ] );
	assert.deepEqual( X.normaliseExcavation( { ...sides, edges: [ ...sides.edges, 'slope', 'sheet-piles' ] } ).edges, sides.edges );
	assert.deepEqual( X.normaliseExcavation( { ...sides, edges: [ 'nonsense', 'slide-rail' ] } ).edges, [ 'slope', 'slide-rail', 'slope', 'slope' ] );
	const bySides = X.saveExcavation( sides );
	assert.deepEqual( bySides.edges, sides.edges );
	assert.deepEqual( X.normaliseExcavation( JSON.parse( JSON.stringify( bySides ) ) ), sides );
	// Edges only for a shaped pit cut edge by edge.
	assert.equal( X.normaliseExcavation( { ...sides, method: 'slope' } ).edges, null );
	assert.equal( X.normaliseExcavation( { width: 12, length: 9, method: 'sides', edges: [ 'bench' ] } ).edges, null );
	// Hydraulic shores are a rail pair across a trench: a shaped pit is drawn with trench boxes, and
	// the checks say so, but it keeps (and saves) the system it was given.
	const hydraulic = X.normaliseExcavation( { method: 'shore', support: 'hydraulic', depth: 3, points } );
	assert.equal( hydraulic.support, 'hydraulic' );
	assert.equal( X.saveExcavation( hydraulic ).support, 'hydraulic' );
	const drawnAs = X.planExcavation( hydraulic );
	assert.equal( drawnAs.geom.system, 'trench-box' );
	assert.ok( drawnAs.geom.edges.every( e => e.system === 'trench-box' ) );
	assert.match( drawnAs.flags.find( f => f.id === 'hydraulic-shaped' ).text, /trench boxes are drawn instead/ );
	assert.ok( ! X.planExcavation( { method: 'shore', support: 'trench-box', depth: 3, points } ).flags.some( f => f.id === 'hydraulic-shaped' ) );
	assert.deepEqual( X.methodPatch( 'sides', hydraulic ).edges, points.map( () => 'trench-box' ) );
	assert.equal( X.normaliseExcavation( { method: 'shore', support: 'hydraulic', width: 3, length: 9 } ).support, 'hydraulic' );

	// Benched stays benched.
	assert.equal( X.normaliseExcavation( { method: 'bench', points } ).method, 'bench' );
	// Not points: none saved.
	const rect = X.saveExcavation( X.normaliseExcavation( { width: 12, length: 9, method: 'shore', support: 'sheet-piles' } ) );
	assert.ok( ! ( 'points' in rect ) );
	assert.equal( X.normaliseExcavation( { points: [ [ 0, 0 ], [ 1, 1 ] ] } ).points, null );

} );

test( 'a short edge or a narrow notch doesn\'t lose the floor or the cut', () => {

	// A 20 m square with one corner cut off 0.5 m: the floor is still about 14 m square.
	const chamfer = { depth: 3, slope: 1, points: [ [ 0, 0 ], [ 20, 0 ], [ 20, 19.5 ], [ 19.5, 20 ], [ 0, 20 ] ] };
	const geom = X.excavationGeometry( X.normaliseExcavation( chamfer ) );
	const shape = X.outlines( geom );
	assert.ok( shape.floor, 'a floor' );
	assert.ok( Math.abs( shape.floorSize.width - 14 ) < 0.05 && Math.abs( shape.floorSize.length - 14 ) < 0.05, JSON.stringify( shape.floorSize ) );
	assert.equal( shape.meets, null );
	const design = X.planExcavation( chamfer );
	assert.equal( design.quantities.trench, false );
	assert.ok( X.compareMethods( X.normaliseExcavation( chamfer ) ).length > 1 );
	// The same, but the 20 m square with no corner cut: about the same volume.
	const square = X.planExcavation( { ...chamfer, points: [ [ 0, 0 ], [ 20, 0 ], [ 20, 20 ], [ 0, 20 ] ] } );
	assert.ok( Math.abs( design.quantities.volume - square.quantities.volume ) < 1, `${ design.quantities.volume } and ${ square.quantities.volume }` );

	// A U-shaped floor whose arms are 1 m apart, 3 m deep at 1 : 1: the ridge between them is cut
	// to 2.5 m (0.5 m out from the floor), and the top is one outline 3 m round the floor.
	const U = [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 5.5, 10 ], [ 5.5, 2 ], [ 4.5, 2 ], [ 4.5, 10 ], [ 0, 10 ] ];
	const u = X.excavationGeometry( X.normaliseExcavation( { depth: 3, slope: 1, outline: 'floor', points: U } ) );
	assert.ok( Math.abs( X.depthAt( u, 5, 8, 3 ) - 2.5 ) < 1e-9, `${ X.depthAt( u, 5, 8, 3 ) }` );
	assert.equal( X.depthAt( u, 5, 1, 3 ), 3 );
	const top = X.outlines( u ).topSize;
	assert.ok( Math.abs( top.width - 16 ) < 1e-6 && Math.abs( top.length - 16 ) < 1e-6, JSON.stringify( top ) );
	let sum = 0;
	const step = 0.05;
	for ( let x = - 4 + step / 2; x < 14; x += step ) for ( let y = - 4 + step / 2; y < 14; y += step ) sum += Math.max( 0, X.depthAt( u, x, y, 3 ) ) * step * step;
	const volume = X.cutVolume( u );
	assert.ok( Math.abs( volume - sum ) < 0.02 * sum, `${ volume } m³, ${ sum } m³ summed` );

	// Points the same to the centimetre are one point; fewer than three, or none apart, a rectangle.
	assert.deepEqual( X.normaliseExcavation( { points: [ [ 0, 0 ], [ 20, 0 ], [ 20, 20 ], [ 20.001, 20.001 ], [ 0, 20 ], [ 0, 0.002 ] ] } ).points, [ [ 0, 0 ], [ 20, 0 ], [ 20, 20 ], [ 0, 20 ] ] );
	assert.equal( X.normaliseExcavation( { points: [ [ 0, 0 ], [ 0.001, 0 ], [ 5, 5 ] ] } ).points, null );
	assert.equal( X.normaliseExcavation( { points: [ [ 0, 0 ], [ 5, 0 ], [ 10, 0 ] ] } ).points, null );

} );

test( 'a floor in pieces, and a top with a hole: every loop counts', async () => {

	// Two 10 m lobes joined by a 1 m neck, drawn by the top, 3 m deep at 1 : 1: two 4 m floors.
	const dumbbell = [ [ 0, 0 ], [ 10, 0 ], [ 10, 4.5 ], [ 14, 4.5 ], [ 14, 0 ], [ 24, 0 ], [ 24, 10 ], [ 14, 10 ], [ 14, 5.5 ], [ 10, 5.5 ], [ 10, 10 ], [ 0, 10 ] ];
	const params = X.normaliseExcavation( { depth: 3, slope: 1, points: dumbbell } );
	const geom = X.excavationGeometry( params );
	const shape = X.outlines( geom );
	assert.equal( shape.floorLoops.length, 2 );
	assert.ok( Math.abs( shape.floorArea - 32 ) < 0.32, `${ shape.floorArea } m² of floor` );
	assert.ok( Math.abs( shape.floorSize.width - 18 ) < 0.05 && Math.abs( shape.floorSize.length - 4 ) < 0.05, JSON.stringify( shape.floorSize ) );
	// The other ways to dig the same floors, against the same floors dug on a fine grid: a slope s
	// is (e - 3 + s * 3) / s deep e in from the points, benches a riser for each bench in.
	const { polygonDistance } = await import( '../src/polygon.js' );
	const options = X.compareMethods( params );
	assert.ok( options.length >= 2 );
	for ( const option of options ) {

		const p = X.normaliseExcavation( { ...params, method: option.method === 'bench' ? 'bench' : 'slope', slopeBy: option.current ? params.slopeBy : 'soil' } );
		const slope = X.slopeOf( p );
		const bench = X.excavationGeometry( p ).profile;
		const step = 0.05;
		let sum = 0;
		for ( let u = - 6 + step / 2; u < 30; u += step ) for ( let v = - 6 + step / 2; v < 16; v += step ) {

			const e = polygonDistance( dumbbell, u, v ) - 3 + bench.run;
			if ( e <= 0 ) continue;
			sum += ( bench.method === 'bench' ? Math.min( 3, bench.rise * Math.min( bench.steps, Math.floor( e / bench.benchWidth ) + 1 ) ) : Math.min( 3, e / slope ) ) * step * step;

		}

		assert.ok( Math.abs( option.volume - sum ) < 0.02 * sum, `${ option.label }: ${ option.volume } m³, ${ sum } m³ summed` );

	}

	// A floor that's a ring round a 24 m courtyard, with a 1 m gap: the top has a hole in it.
	const C = [ [ 0, 0 ], [ 30, 0 ], [ 30, 30 ], [ 0, 30 ], [ 0, 15.5 ], [ 3, 15.5 ], [ 3, 27 ], [ 27, 27 ], [ 27, 3 ], [ 3, 3 ], [ 3, 14.5 ], [ 0, 14.5 ] ];
	const ring = X.normaliseExcavation( { depth: 3, slope: 1, outline: 'floor', points: C } );
	const g = X.excavationGeometry( ring );
	assert.equal( X.outlines( g ).topLoops.length, 2 );
	let cut = 0;
	const step = 0.05;
	for ( let u = - 4 + step / 2; u < 34; u += step ) for ( let v = - 4 + step / 2; v < 34; v += step ) if ( X.depthAt( g, u, v, 3 ) > 0 ) cut += step * step;
	const area = X.excavationQuantities( ring ).area;
	assert.ok( Math.abs( area - cut ) < 0.02 * cut, `${ area } m², ${ cut } m² cut` );
	assert.ok( Math.abs( X.outlines( g ).topArea - area ) < 1e-9 );

} );

test( 'a polygon\'s flags read naturally: the sides all round, not "side all round"', () => {

	const square = [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ];
	const text = params => X.planExcavation( { points: square, ...params } ).flags.map( f => f.text ).join( ' ' );
	// Steeper than 3 : 4, over 1.2 m deep.
	assert.match( text( { depth: 2, slope: 0.5 } ), /Over 1\.2 m deep with the sides steeper than WorkSafeBC allows/ );
	// Over 6 m: the slopes, or the benches, all round.
	assert.match( text( { depth: 7, slope: 1, outline: 'floor' } ), /the slopes all round to a QRP's written instructions/ );
	assert.match( text( { depth: 7, method: 'bench', outline: 'floor' } ), /the benches all round a professional engineer's design/ );
	for ( const params of [ { depth: 2, slope: 0.5 }, { depth: 7, slope: 1, outline: 'floor' }, { depth: 7, method: 'bench', outline: 'floor' } ] ) assert.doesNotMatch( text( params ), /side all round|sides all round/ );

} );

test( 'a polygon\'s outlines in words: area, how far round, and the points', () => {

	const L = [ [ 0, 0 ], [ 24, 0 ], [ 24, 6 ], [ 8, 6 ], [ 8, 20 ], [ 0, 20 ] ];
	const { geom } = X.planExcavation( { points: L, depth: 2, slope: 1, outline: 'floor' } );
	assert.equal( X.outlineText( geom, 'floor' ), '256 m², 88.0 m round, 6 points' );
	const shape = X.outlines( geom );
	assert.match( X.outlineText( geom, 'top' ), new RegExp( `^${ Math.round( shape.topArea ) } m², [\\d.]+ m round, 2\\.0 m out from the points$` ) );
	const top = X.planExcavation( { points: L, depth: 2, slope: 1 } ).geom;
	assert.match( X.outlineText( top, 'floor' ), /^[\d.]+ m², [\d.]+ m round, 2\.0 m in from the points/ );
	assert.equal( X.outlineText( top, 'top' ), '256 m², 88.0 m round, 6 points' );
	// The sides meet before the floor: said so.
	const v = X.planExcavation( { points: [ [ - 1.5, - 10 ], [ 1.5, - 10 ], [ 1.5, 10 ], [ - 1.5, 10 ] ], depth: 3, slope: 1 } ).geom;
	assert.equal( X.outlineText( v, 'floor' ), 'none: the sides meet 1.5 m down' );

} );

test( 'cutProfile is a polygon pit\'s profile', () => {

	// The trench (trench-design.js) cuts its sides to this, so it must be the one a pit by its
	// points is cut to: sloped, vertical and stepped.
	const square = [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ];
	for ( const given of [ { depth: 2, slope: 1 }, { depth: 2, slope: 0 }, { depth: 3.6, method: 'bench' }, { depth: 4, slopeBy: 'soil', soil: 'B' } ] ) {

		const p = X.normaliseExcavation( given );
		assert.deepEqual( X.cutProfile( p ), X.excavationGeometry( { ...p, points: square } ).profile, JSON.stringify( given ) );

	}

} );

// --- shaped pits, shored or cut edge by edge -------------------------------------------------------

const L = [ [ 0, 0 ], [ 10, 0 ], [ 10, 4 ], [ 4, 4 ], [ 4, 10 ], [ 0, 10 ] ];

test( 'a shaped pit cut one way all round digs exactly as before', () => {

	// Captured before edges existed: depth over a grid and the volume of the L, sloped 1 : 1, 3 m.
	const old = { width: 10, length: 10, depth: 3, slope: 1, points: L };
	const geom = X.excavationGeometry( X.normaliseExcavation( old ) );
	assert.equal( geom.edges, undefined );
	assert.equal( X.cutVolume( geom ), 59.32775355575346 );
	// Every edge sloped the same, cut edge by edge: the same, to the bit.
	const alike = X.excavationGeometry( X.normaliseExcavation( { ...old, method: 'sides', edges: Array( 6 ).fill( 'slope' ) } ) );
	assert.equal( alike.mixed, false );
	for ( let u = - 4; u <= 14; u += 0.5 ) for ( let v = - 4; v <= 14; v += 0.5 ) assert.ok( Math.abs( X.depthAt( alike, u, v, 3 ) - X.depthAt( geom, u, v, 3 ) ) <= 1e-12 || X.depthAt( alike, u, v, 3 ) === X.depthAt( geom, u, v, 3 ), `${ u }, ${ v }` );
	assert.ok( Math.abs( X.cutVolume( alike ) - X.cutVolume( geom ) ) <= 1e-9 );
	// The edges' own depth agrees too, where it's worked out edge by edge.
	const forced = { ...alike, mixed: true };
	for ( let u = - 4; u <= 14; u += 0.5 ) for ( let v = - 4; v <= 14; v += 0.5 ) {

		const a = X.depthAt( forced, u, v, 3 ), b = X.depthAt( geom, u, v, 3 );
		assert.ok( a === b || Math.abs( a - b ) <= 1e-12, `${ u }, ${ v }: ${ a } edge by edge, ${ b }` );

	}

} );

test( 'a shaped pit cut edge by edge: a wall on one edge, slopes on the rest', () => {

	const params = X.normaliseExcavation( { width: 10, length: 10, depth: 3, slope: 1, method: 'sides', edges: [ 'sheet-piles', 'slope', 'slope', 'slope', 'slope', 'slope' ], points: L } );
	const geom = X.excavationGeometry( params );
	assert.equal( geom.mixed, true );
	// Just inside E1 (v = 0, u 0 to 10) the full depth, eased as a rectangle's wall; outside it nothing.
	assert.equal( X.depthAt( geom, 5, 0.6, 3 ), 3 );
	assert.equal( X.depthAt( geom, 5, - 1, 3 ), - Infinity );
	// In from a sloped edge, the slope.
	assert.ok( Math.abs( X.depthAt( geom, 2, 8, 3 ) - 2 ) < 1e-9 );
	// The points are the top; the floor is along E1 and 3 m in elsewhere.
	const shape = X.outlines( geom );
	const onLine = ( loop, test ) => loop.some( test );
	assert.deepEqual( shape.top, L );
	assert.ok( onLine( shape.floor, p => Math.abs( p[ 1 ] ) < 0.05 && p[ 0 ] > 2.9 && p[ 0 ] < 7.1 ), 'the floor at E1' );
	assert.ok( ! onLine( shape.floor, p => p[ 0 ] < 2.95 ), 'the floor 3 m in from E6' );
	// Drawn by the floor, the top is the points along E1 and 3 m out elsewhere.
	const byFloor = X.outlines( X.excavationGeometry( { ...params, outline: 'floor' } ) );
	assert.ok( onLine( byFloor.top, p => Math.abs( p[ 1 ] ) < 0.05 && p[ 0 ] < - 2.9 ) && onLine( byFloor.top, p => Math.abs( p[ 1 ] ) < 0.05 && p[ 0 ] > 12.9 ), 'the top along E1, the wall running on into the slopes\' wings' );
	assert.ok( ! onLine( byFloor.top, p => p[ 1 ] < - 0.05 ), 'nothing dug past the wall' );
	assert.ok( onLine( byFloor.top, p => Math.abs( p[ 0 ] + 3 ) < 0.05 ), 'the top 3 m out past E6' );
	assert.deepEqual( byFloor.floor, L );
	// Its volume, against the surface summed on a fine grid.
	let sum = 0;
	const step = 0.05;
	for ( let u = - 4 + step / 2; u < 14; u += step ) for ( let v = - 4 + step / 2; v < 14; v += step ) sum += Math.max( 0, X.depthAt( geom, u, v, 3 ) ) * step * step;
	const volume = X.cutVolume( geom );
	assert.ok( Math.abs( volume - sum ) < 0.02 * sum, `${ volume } m³, ${ sum } m³ summed` );
	// The wall's area: E1 between the slopes' faces, less in their wings.
	const wall = X.planExcavation( params ).quantities.walls[ 0 ];
	assert.equal( wall.side, 'E1' );
	assert.ok( wall.area < 10 * 3 && wall.area > 10 * 3 - 2 * 4.5 - 1e-6, `${ wall.area }` );
	// Nothing to compare it with fairly.
	assert.deepEqual( X.compareMethods( params ), [] );

} );

test( 'a square drawn by points and shored as the rectangle has the rectangle\'s quantities', () => {

	const base = { width: 12, length: 12, depth: 6, method: 'shore', support: 'sheet-piles', bracing: 'auto' };
	const rect = X.planExcavation( base );
	const square = X.planExcavation( { ...base, points: [ [ - 6, - 6 ], [ 6, - 6 ], [ 6, 6 ], [ - 6, 6 ] ] } );
	const count = ( d, type ) => d.plan.members.filter( m => m.type === type ).length;
	assert.equal( square.plan.type, 'struts' );
	assert.deepEqual( square.plan.levels, rect.plan.levels );
	assert.deepEqual( square.plan.pileLength, rect.plan.pileLength );
	const sheets = d => d.quantities.walls.map( w => w.sheets ).sort();
	sheets( square ).forEach( ( n, i ) => assert.ok( Math.abs( n - sheets( rect )[ i ] ) <= 1 ) );
	assert.ok( Math.abs( square.quantities.walers - rect.quantities.walers ) <= 0.02 * rect.quantities.walers, `${ square.quantities.walers } m of waler, ${ rect.quantities.walers } m` );
	assert.equal( count( square, 'strut' ), count( rect, 'strut' ) );
	assert.equal( count( square, 'corner' ), count( rect, 'corner' ) );
	assert.equal( count( square, 'corner' ) / square.plan.levels.length, 4 );
	assert.deepEqual( square.quantities.cornerPiles, { standard: 4, fabricated: 0 } );
	assert.ok( Math.abs( square.quantities.volume - rect.quantities.volume ) < 1e-3 * rect.quantities.volume );
	// The struts span the same, square off the walls.
	const span = d => d.plan.members.filter( m => m.type === 'strut' ).map( m => m.length.toFixed( 6 ) ).sort();
	assert.deepEqual( span( square ), span( rect ) );

} );

test( 'a convex pentagon of soldier piles: rakers, corner braces and walers mitred at the corners', () => {

	// 32 m across, 6 m deep.
	const pentagon = Array.from( { length: 5 }, ( _, i ) => [ 16 * Math.cos( Math.PI / 2 + i * 2 * Math.PI / 5 ), 16 * Math.sin( Math.PI / 2 + i * 2 * Math.PI / 5 ) ].map( x => Math.round( x * 100 ) / 100 ) );
	// Rakers asked for (suggested, it's tied back).
	const design = X.planExcavation( { depth: 6, method: 'shore', support: 'soldier-piles', bracing: 'rakers', points: pentagon } );
	const { plan, quantities } = design;
	// No two edges face each other: rakers on all five.
	assert.equal( plan.type, 'rakers' );
	assert.deepEqual( Object.values( plan.sideTypes ), Array( 5 ).fill( 'rakers' ) );
	assert.ok( quantities.rakers.count >= 5 * plan.levels.length );
	assert.equal( quantities.kickers, quantities.rakers.count );
	// Corners of 108°: braced, every level, and a soldier pile at each.
	assert.equal( quantities.corners, 5 * plan.levels.length );
	assert.deepEqual( plan.corners.map( c => c.kind ), Array( 5 ).fill( 'corner-soldier' ) );
	// The ring of piles shares its corners: bays all round, no more.
	assert.equal( quantities.piles[ 'soldier-piles' ], quantities.walls.reduce( ( sum, w ) => sum + w.bays, 0 ) );
	// Each waler's end meets the next one's start (to a millimetre), mitred to the corner.
	plan.levels.forEach( ( _, level ) => {

		const walers = plan.members.filter( m => m.type === 'waler' && m.level === level );
		assert.equal( walers.length, 5 );
		walers.forEach( ( w, i ) => {

			const next = walers[ ( i + 1 ) % 5 ];
			assert.ok( Math.hypot( w.b[ 0 ] - next.a[ 0 ], w.b[ 1 ] - next.a[ 1 ], w.b[ 2 ] - next.a[ 2 ] ) < 1e-3 );
			assert.ok( Math.abs( w.mitre[ 1 ] - 108 ) < 0.5 );

		} );

	} );
	// Rakers lean in off the walers, to kicker blocks on the floor, none on another.
	for ( const m of plan.members.filter( m => m.type === 'raker' ) ) assert.ok( Math.abs( m.b[ 1 ] + 6 ) < 1e-9 && m.a[ 1 ] > m.b[ 1 ] );
	const kickers = plan.members.filter( m => m.type === 'kicker' );
	for ( const p of kickers ) for ( const q of kickers ) if ( p !== q && p.side !== q.side ) assert.ok( Math.hypot( p.a[ 0 ] - q.a[ 0 ], p.a[ 2 ] - q.a[ 2 ] ) > 1.5 );
	assert.ok( ! design.flags.some( f => f.id === 'raker-clash' || f.id === 'raker-room' ) );
	// Half the size, there's no room for rakers off any wall beside another's: said plainly, and none
	// drawn as if they held it.
	const small = X.planExcavation( { depth: 6, method: 'shore', support: 'soldier-piles', bracing: 'rakers', points: pentagon.map( p => p.map( x => x / 2 ) ) } );
	assert.match( small.flags.find( f => f.id === 'raker-room' ).text, /No room on the floor for rakers off E1, E2, E3, E4 and E5/ );
	// And the plan says so: no rakers drawn, so it isn't called rakers, but an engineer's bracing design
	// (the walers and corner braces drawn stay in).
	assert.equal( small.plan.type, 'design' );
	assert.deepEqual( Object.values( small.plan.sideTypes ), Array( 5 ).fill( 'design' ) );
	assert.equal( small.quantities.rakers.count, 0 );
	assert.ok( small.quantities.corners > 0 );
	const read = planShoring( { type: 'excavation', width: 10, length: 10, depth: 6, method: 'shore', support: 'soldier-piles', bracing: 'rakers', points: pentagon.map( p => p.map( x => x / 2 ) ) } );
	assert.match( read.levels, /^To an engineer's bracing design \(no room on the floor for rakers\)/ );
	assert.doesNotMatch( read.levels, /Rakers to kicker blocks/ );
	assert.match( read.summary, /no room for rakers, so the bracing is to an engineer's design/ );

} );

test( 'a shaped pit\'s end wall is held by its corner braces when both its corners are braced and its neighbours strutted', () => {

	// A 10 by 16 m pit with one corner nicked off: E2 and E5 face each other and are strutted, and
	// corners 1 and 2 (E1's ends) are square and braced. Corner 3 (169°) isn't, but it's E2's far end,
	// not E1's: E1 is held as a rectangle's end wall is, with no rakers.
	const points = [ [ - 5, - 7 ], [ 5, - 7 ], [ 5, 5 ], [ 4.2, 9 ], [ - 5, 9 ] ];
	// Struts asked for (suggested, E3 and E4 are tied back), at the two levels and 4.5 m spacing on
	// W360 walers this pit had before (one level on W610s leaves room for rakers off E3 and E4).
	const design = X.planExcavation( { depth: 6, method: 'shore', support: 'sheet-piles', bracing: 'struts', spacing: 4.5, levels: '1.5, 3.75', points } );
	const { plan } = design;
	assert.equal( plan.type, 'struts' );
	assert.deepEqual( plan.struts.pairs.flat().sort(), [ 2, 5 ] );
	assert.ok( plan.corners.find( c => c.n === 3 ).angle > 150 );
	assert.equal( plan.sideTypes[ 1 ], 'struts' );
	assert.ok( ! plan.members.some( m => m.type === 'raker' && m.side === 1 ) );
	// E3 and E4, with no wall opposite and no room for rakers: said to be to an engineer's design,
	// not rakers.
	for ( const n of [ 3, 4 ] ) assert.equal( plan.sideTypes[ n ], 'design' );
	const read = planShoring( { type: 'excavation', width: 10, length: 10, depth: 6, method: 'shore', support: 'sheet-piles', bracing: 'struts', spacing: 4.5, levels: '1.5, 3.75', points } );
	assert.match( read.summary, /no room for rakers off E3 and E4/ );
	assert.match( read.levels, /^Walers and struts.*E3 and E4 to an engineer's bracing design/ );

} );

test( 'an L of sheet piles: braced, it needs an engineer; a cantilever, it doesn\'t', () => {

	// Rakers asked for (suggested, it's tied back: see the test above).
	const deep = X.planExcavation( { width: 10, length: 10, depth: 6, method: 'shore', support: 'sheet-piles', bracing: 'rakers', points: L } );
	assert.equal( deep.plan.type, 'design' );
	assert.equal( deep.plan.members.length, 0 );
	const flag = deep.flags.find( f => f.id === 'needs-bracing-design' );
	assert.match( flag.text, /engineer's bracing design; none are drawn/ );
	assert.ok( ! deep.flags.some( f => f.id === 'cantilever' ) );
	// Six corner piles: a 90° turn at each, the inside one (270°) as well: the same corner section
	// serves an inside or an outside corner.
	assert.equal( deep.plan.corners.length, 6 );
	assert.deepEqual( deep.quantities.cornerPiles, { standard: 6, fabricated: 0 } );
	assert.equal( deep.plan.corners.find( c => c.n === 4 ).angle, 270 );
	// 3 m deep: a cantilever, fine for any shape.
	const shallow = X.planExcavation( { width: 10, length: 10, depth: 3, method: 'shore', support: 'sheet-piles', bracing: 'auto', points: L } );
	assert.equal( shallow.plan.type, 'none' );
	assert.equal( shallow.plan.members.length, 0 );
	assert.ok( ! shallow.flags.some( f => f.id === 'needs-bracing-design' ) );
	// A corner turned to another angle is fabricated.
	const kite = X.planExcavation( { depth: 3, method: 'shore', support: 'sheet-piles', points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 8 ], [ 0, 4 ] ] } );
	assert.ok( kite.quantities.cornerPiles.fabricated >= 2 );

} );

test( 'slide rail turns corners at posts, but not sharp or inside ones; short edges get none', () => {

	const triangle = X.planExcavation( { depth: 3, method: 'shore', support: 'slide-rail', points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 6.93 ] ] } );
	// The 30° corner at point 1: flagged, with no post.
	assert.ok( triangle.flags.some( f => f.id === 'corner-too-sharp' && /points 1 and 3\b/.test( f.text ) ) );
	assert.ok( ! triangle.plan.corners.some( c => c.n === 1 ) );
	assert.ok( triangle.plan.corners.some( c => c.n === 2 && c.kind === 'corner-post' && c.standard ) );
	const l = X.planExcavation( { depth: 3, method: 'shore', support: 'slide-rail', points: L } );
	assert.ok( l.flags.some( f => f.id === 'corner-inside' && /point 4\b/.test( f.text ) ) );
	assert.equal( l.quantities.slideRail.cornerPosts, 5 );
	const notch = X.planExcavation( { depth: 3, method: 'shore', support: 'slide-rail', points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 8.5, 10 ], [ 0, 10 ] ] } );
	assert.ok( notch.flags.some( f => f.id === 'edge-too-short-rail' && /E3/.test( f.text ) ) );
	assert.ok( ! notch.plan.slideRail.edges.some( e => e.n === 3 ) );

} );

test( 'trench boxes spread between facing edges; the rest is flagged, not faked', () => {

	const trench = X.planExcavation( { depth: 3, method: 'shore', support: 'trench-box', points: [ [ - 1.5, - 10 ], [ 1.5, - 10 ], [ 1.5, 10 ], [ - 1.5, 10 ] ] } );
	assert.equal( trench.plan.boxes.length, 1 );
	assert.deepEqual( trench.plan.boxes[ 0 ].edges, [ 2, 4 ] );
	assert.ok( Math.abs( trench.plan.boxes[ 0 ].width - 3 ) < 1e-9 );
	assert.ok( trench.flags.some( f => f.id === 'open-corner' && /ends across E1 and E3/.test( f.text ) ) );
	assert.ok( ! trench.flags.some( f => f.id.startsWith( 'no-opposite-panel' ) ) );
	// An L of 3 m arms: boxes up each arm, the corner square between them left bare, and said so.
	const l = X.planExcavation( { depth: 3, method: 'shore', support: 'trench-box', points: [ [ 0, 0 ], [ 3, 0 ], [ 3, 7 ], [ 10, 7 ], [ 10, 10 ], [ 0, 10 ] ] } );
	assert.equal( l.plan.boxes.length, 2 );
	assert.ok( l.quantities.boxes > 0 );
	assert.match( l.flags.find( f => f.id === 'box-gap' ).text, /E6 \(3\.\d m\)/ );
	// A wide L: the long edges have nothing within reach to spread against.
	const wide = X.planExcavation( { depth: 3, method: 'shore', support: 'trench-box', points: [ [ 0, 0 ], [ 20, 0 ], [ 20, 8 ], [ 8, 8 ], [ 8, 20 ], [ 0, 20 ] ] } );
	assert.ok( wide.flags.some( f => f.id.startsWith( 'no-opposite-panel' ) ) );

} );

test( 'a shaped pit\'s quantities cover the whole outline', () => {

	const design = X.planExcavation( { depth: 3, method: 'shore', support: 'sheet-piles', points: [ [ 0, 0 ], [ 20, 0 ], [ 20, 8 ], [ 12, 14 ], [ 0, 14 ] ] } );
	const { quantities } = design;
	assert.equal( quantities.walls.length, 5 );
	assert.equal( quantities.piles[ 'sheet-piles' ], quantities.walls.reduce( ( sum, w ) => sum + w.sheets, 0 ) );
	assert.equal( quantities.cornerPiles.standard + quantities.cornerPiles.fabricated, 5 );
	// Each edge's sheets less half a sheet at each corner pile: the 20 m edge is 32 sheets, not 33,
	// with a corner pile at each end.
	assert.equal( quantities.walls.find( w => w.n === 1 ).sheets, 32 );
	assert.deepEqual( quantities.walls.map( w => w.sheets ), design.geom.edges.map( e => Math.round( ( e.length - 0.6 ) / 0.6 ) ) );
	assert.ok( Math.abs( quantities.wallArea - 3 * quantities.walls.reduce( ( sum, w ) => sum + w.length, 0 ) ) < 1e-6 );
	assert.equal( quantities.zones.shored.length, 5 );
	// Mixed systems on one pit: each counted on its own, the corners between them junctions.
	const mixed = X.planExcavation( { depth: 3, method: 'sides', edges: [ 'sheet-piles', 'soldier-piles', 'soldier-piles', 'slope' ], points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 9 ], [ 0, 9 ] ] } );
	assert.ok( mixed.quantities.piles[ 'sheet-piles' ] > 0 && mixed.quantities.piles[ 'soldier-piles' ] > 0 );
	assert.equal( mixed.plan.corners.find( c => c.n === 2 ).kind, 'junction' );
	assert.equal( mixed.quantities.piles[ 'soldier-piles' ], mixed.quantities.walls.filter( w => w.system === 'soldier-piles' ).reduce( ( sum, w ) => sum + w.bays + 1, 0 ) - 1 );

} );

test( 'a shaped pit\'s section: walls where the cut crosses them, walers in them, rows by edge', () => {

	const L6 = [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, - 1 ], [ - 1, - 1 ], [ - 1, 5 ], [ - 5, 5 ] ];
	const design = X.planExcavation( { depth: 3.5, method: 'shore', support: 'sheet-piles', bracing: 'struts', points: L6 } );
	// Across at v = -3: through E6 (u = -5) and E2 (u = 5).
	const drawing = sectionDrawing( design, { along: false, at: - 3 } );
	const steel = drawing.fills.filter( f => f.kind === 'steel' );
	assert.equal( steel.length, 2 );
	const toe = - 3.5 - design.plan.toe;
	for ( const wall of steel ) {

		const ys = wall.points.map( p => p[ 1 ] );
		assert.ok( Math.abs( Math.min( ...ys ) - toe ) < 1e-9 && Math.abs( Math.max( ...ys ) - 1 ) < 1e-9, 'from the toe to the stick-up' );

	}

	const [ west, east ] = steel.map( f => f.points.map( p => p[ 0 ] ) );
	assert.ok( Math.min( ...west ) < - 5 && Math.max( ...west ) > - 5 && Math.min( ...east ) < 5 && Math.max( ...east ) > 5 );
	assert.ok( drawing.labels.some( l => /^E6 · sheet piles, [\d.]+ m sheets$/.test( l.text ) ) && drawing.labels.some( l => /^E2 · sheet piles/.test( l.text ) ) );
	// Braced (struts asked for, an inside corner): no members, so none in the section either.
	assert.equal( design.plan.type, 'design' );
	assert.ok( ! drawing.fills.some( f => f.kind === 'member' ) );
	// A pentagon braced on walers: the walers where the cut crosses its walls, at every level.
	const pentagon = Array.from( { length: 5 }, ( _, i ) => [ 16 * Math.cos( Math.PI / 2 + i * 2 * Math.PI / 5 ), 16 * Math.sin( Math.PI / 2 + i * 2 * Math.PI / 5 ) ].map( x => Math.round( x * 100 ) / 100 ) );
	const braced = X.planExcavation( { depth: 6, method: 'shore', support: 'soldier-piles', bracing: 'auto', points: pentagon } );
	const cut = sectionDrawing( braced, { along: false, at: 0 } );
	assert.equal( cut.fills.filter( f => f.member === 'waler' ).length, 2 * braced.plan.levels.length );
	// Rows by edge.
	const rows = Object.fromEntries( quantityRows( braced ) );
	assert.match( rows[ 'Soldier piles + lagging' ], /\(edges E1, E2, E3, E4, E5\)$/ );
	const sheet = Object.fromEntries( quantityRows( design ) );
	assert.equal( sheet[ 'Corner piles' ], '6 standard (90°)' );

} );
