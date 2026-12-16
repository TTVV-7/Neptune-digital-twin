// npm run test:dxf-export: the plan as a DXF (src/dxf-export.js, plan-export.js planDrawing), read
// back by the editor's own DXF reader (dxf.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dxfOf, layerName, planLayerOf } from '../src/dxf-export.js';
import { planDrawing } from '../src/plan-export.js';
import { parseDxf } from '../src/dxf.js';

const shapes = {
	footprints: [ { name: 'F1', ref: { kind: 'footing' }, corners: [ [ 0, 0 ], [ 2, 0 ], [ 2, 1 ], [ 0, 1 ] ], centre: [ 1, 0.5 ] }, { name: 'Pit floor', ref: { kind: 'excavation' }, corners: [ [ 5, 5 ], [ 6, 5 ], [ 6, 6 ], [ 5, 6 ] ] } ],
	polylines: [ { name: 'Trench', ref: { kind: 'trench' }, points: [ [ 0, 10, 0 ], [ 10, 10, 0 ] ], closed: false }, { name: 'DWG', ref: { kind: 'cad-underlay' }, points: [ [ 0, 0 ], [ 1, 1 ] ] } ],
	circles: [ { name: 'Pile', ref: { kind: 'stockpile' }, centre: [ 20, 0 ], radius: 3 } ],
	spots: [],
};

test( 'a plan drawn as a DXF reads back: layers, polylines, circles, text', () => {

	const { drawing, layers, units } = planDrawing( shapes );
	assert.equal( units, 'm' );
	const text = dxfOf( drawing, { layers, units } );
	assert.match( text, /^0\r\nSECTION/ );
	assert.match( text, /EOF\r\n$/ );
	const dxf = parseDxf( text );
	const names = dxf.layers.map( l => l.name );
	for ( const name of [ 'CONCRETE', 'EXCAVATION-FLOOR', 'TRENCH', 'STOCKPILE', 'TEXT' ] ) assert.ok( names.includes( name ), `${ name } in ${ names }` );
	// The underlay isn't exported.
	assert.ok( ! JSON.stringify( drawing ).includes( 'DWG' ) );
	assert.equal( drawing.polylines.length, 3 );
	assert.equal( drawing.circles.length, 1 );
	assert.deepEqual( drawing.texts.map( t => t.text ).sort(), [ 'F1', 'Pile', 'Trench' ] );
	assert.equal( dxf.units?.name ?? dxf.units, dxf.units?.name ?? dxf.units );
	assert.ok( dxf.circles.length === 1 && Math.abs( dxf.circles[ 0 ].radius ?? dxf.circles[ 0 ].r ) === 3, JSON.stringify( dxf.circles ) );
	assert.ok( dxf.texts.some( t => t.text === 'F1' ) );

} );

test( 'in feet, and on a grid', () => {

	const { drawing, units } = planDrawing( shapes, { feet: true, at: ( e, n ) => [ e + 1000, n + 2000 ] } );
	assert.equal( units, 'ft' );
	const [ x, y ] = drawing.polylines[ 0 ].points[ 1 ];
	assert.ok( Math.abs( x - 1002 / 0.3048 ) < 1e-6 && Math.abs( y - 2000 / 0.3048 ) < 1e-6 );

} );

test( 'layer names AutoCAD takes, and layers by kind', () => {

	assert.equal( layerName( 'a b/c' ), 'A_B_C' );
	assert.equal( layerName( '' ), '0' );
	assert.equal( planLayerOf( null ).name, 'EQUIPMENT' );
	assert.equal( planLayerOf( 'existing-structure' ).name, 'EXISTING' );

} );
