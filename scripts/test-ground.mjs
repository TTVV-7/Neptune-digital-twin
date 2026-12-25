// npm run test:ground: what's in the ground, for World Drive Build in BC (docs/ground.md), without a page or the
// network: what may be asked of the province, and what's made of its answers.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CELL as ASKED, getGround, groundAsk, groundCell } from '../worker/drive/ground.js';
import { CELL, GroundData, areasOf, cellOf, coreOf, inBC, soilOf, soilRow, wellFor, wellsOf } from '../src/ground-layers/ground-data.js';
import { STUFF, drilled } from '../src/ground-layers/words.js';

const soils = JSON.parse( readFileSync( new URL( '../drive/public/ground/soils.json', import.meta.url ) ) );
const near = ( a, b, by = 1e-6 ) => assert.ok( Math.abs( a - b ) < by, `${ a } is not ${ b }` );
const ask = text => groundAsk( new URLSearchParams( text ) );

// The province's own answers, cut down: Cloverdale, December 2026.
const BOSE = { SIFT_ID: 77897, PROJ_NAME: 'Soils of the Langley-Vancouver Map Area (1:50000)', SOILNAME_1: 'NICHOLSON', SOILSYM_1: 'BCNCH~~~~~N', PERCENT_1: 30, DRAIN_1: 'MW', MDEP_1: 'EOLI', TEXTURE_1: 'SIL', SOILNAME_2: 'BOSE', SOILSYM_2: 'BCBOS~~~~~N', PERCENT_2: 70, DRAIN_2: 'MW', MDEP_2: 'MARI', TEXTURE_2: 'LS', SOILNAME_3: null };
const layer = ( from, to, text, more = {} ) => ( { type: 'Feature', geometry: { type: 'Point', coordinates: [ - 122.7226, 49.1108 ] }, properties: { WELL_TAG_NUMBER: 1842, LITHOLOGY_FROM: from, LITHOLOGY_TO: to, LITHOLOGY_RAW_DATA: text, FINISHED_WELL_DEPTH: 125, STATIC_WATER_LEVEL: 20, BEDROCK_DEPTH: null, WELL_DETAILS_URL: 'https://apps.nrs.gov.bc.ca/gwells/well/1842', ...more } } );
const WELL = { features: [ layer( 2, 118, 'CLAY' ), layer( 0, 2, 'TOP SOIL' ), layer( 118, 124, 'HARDPAN' ), layer( 124, 125, 'GRAVEL' ), layer( 125, 125, 'nothing' ) ] };

test( 'only the four maps, and only cells of BC, can be asked for', () => {

	const url = new URL( ask( 'layer=soil&cell=575_55' ) );
	assert.equal( url.hostname, 'openmaps.gov.bc.ca' );
	assert.equal( url.searchParams.get( 'bbox' ), '-122.7500,49.1000,-122.7200,49.1200,EPSG:4326' );
	for ( const bad of [ '', 'layer=soil', 'cell=575_55', 'layer=toString&cell=575_55', 'layer=soil&cell=-1_5', 'layer=soil&cell=900_1', 'layer=soil&cell=1_620', 'layer=soil&cell=1_2%26x', 'layer=https://x.y&cell=1_2' ] ) assert.equal( ask( bad ), null, bad );
	assert.deepEqual( ASKED, CELL, 'the page and the Worker count cells alike' );
	assert.deepEqual( cellOf( 49.107, - 122.727 ), [ 575, 55 ] );

} );

test( 'a mistake told in XML, or no answer, is a failure and never kept', async () => {

	const answer = ( type, status = 200 ) => async () => new Response( '{}', { status, headers: { 'content-type': type } } );
	assert.equal( await ( await groundCell( 'x', answer( 'application/json;charset=UTF-8' ) ) ).text(), '{}' );
	await assert.rejects( groundCell( 'x', answer( 'application/xml' ) ) );
	await assert.rejects( groundCell( 'x', answer( 'application/json', 503 ) ) );
	await assert.rejects( getGround( { url: new URL( 'https://a.b/api/ground?layer=roads&cell=1_1' ) } ), { status: 400 } );

} );

test( 'BC, and not its neighbours', () => {

	for ( const [ lat, lon ] of [ [ 49.107, - 122.727 ], [ 48.43, - 123.37 ], [ 49.89, - 119.5 ], [ 54.3, - 130.3 ], [ 49.5, - 115.77 ] ] ) assert.ok( inBC( { lat, lon } ), `${ lat },${ lon }` );
	for ( const [ lat, lon ] of [ [ 47.6, - 122.3 ], [ 48.75, - 122.48 ], [ 51.05, - 114.07 ], [ 40.7, - 74 ], [ 60.7, - 135 ] ] ) assert.ok( ! inBC( { lat, lon } ), `${ lat },${ lon }` );

} );

test( 'a driller\'s words come down to what it mostly is', () => {

	for ( const [ text, stuff ] of Object.entries( {
		'Silty clay': 'clay', 'Silty, fine sand': 'sand', 'SAND & GRAVEL W.B.': 'gravel', 'Hardpan': 'till', 'Gravelly till': 'till', 'Top soil': 'organic', 'Bedrock cglte': 'rock', 'Sandstone wb': 'rock', 'Fill material': 'fill',
		'Dirty silty grey sand w gravel': 'sand', 'Silty blue clay w trace of gravel': 'clay', 'Sand with some gravel': 'sand', 'Gravel, in silty fine sand': 'gravel', 'Much quicksand below': 'sand', 'Clay with rock below': 'clay', 'Dug hole': 'unknown', '-?-': 'unknown',
	} ) ) assert.equal( drilled( text ), stuff, text );
	assert.equal( drilled( null ), 'unknown' );
	assert.ok( [ 'clay', 'unknown' ].every( stuff => STUFF[ stuff ] ) );

} );

test( 'a well is gathered from its layers, in metres, from the top down', () => {

	const [ well, ...more ] = wellsOf( WELL );
	assert.equal( more.length, 0 );
	assert.deepEqual( well.layers.map( l => l.stuff ), [ 'organic', 'clay', 'till', 'gravel' ] );
	assert.equal( well.layers[ 0 ].text, 'Top soil' );
	near( well.deep, 38.1 );
	near( well.water, 6.096 );
	assert.equal( well.rock, null );
	assert.deepEqual( wellsOf( { features: [ layer( 0, 5, '' ) ] } ), [], 'nothing told, no well' );
	assert.deepEqual( wellsOf( { features: [ layer( 0, 5, '-?-' ) ] } ), [] );
	assert.equal( wellsOf( { features: [ layer( 0, 5, 'Till' ), layer( 5, 9, '-?' ) ] } )[ 0 ].layers[ 1 ].text, 'Not said' );

} );

test( 'a soil area says its soils, most of it first, with the layers of each', () => {

	const { parts, survey } = soilOf( BOSE, soils );
	assert.deepEqual( parts.map( p => [ p.name, p.percent ] ), [ [ 'Bose', 70 ], [ 'Nicholson', 30 ] ] );
	assert.ok( parts[ 0 ].layers.length >= 4 );
	assert.equal( parts[ 0 ].layers[ 0 ].top, 0 );
	parts[ 0 ].layers.forEach( l => assert.ok( l.bottom > l.top && l.bottom < 3, 'metres' ) );
	assert.match( survey, /Langley-Vancouver/ );
	assert.equal( soilOf( { SOILNAME_1: 'LULU', SOILSYM_1: 'BCLULd~~~~A', MDEP_1: 'FNPT', PERCENT_1: 70 }, soils ).parts[ 0 ].stuff, 'organic', 'a bog is painted as peat' );
	assert.equal( soilOf( BOSE, {} ).parts[ 0 ].name, 'Bose', 'its name is known before the table is here' );
	assert.equal( soilRow( 'BCBOS     N', soils ), soils[ 'BCBOS~~~~~N' ] );
	assert.equal( soilRow( 'nonsense', soils ), null );

} );

test( 'where the surveyors mapped none, that\'s what is said', () => {

	const town = soilOf( { SOILNAME_1: 'UNCLASSIFIED URBAN', SOILSYM_1: 'BCUUU~~~~~N', PERCENT_1: 100 }, soils );
	assert.deepEqual( [ town.parts, town.none ], [ [], 'built over, so not surveyed' ] );
	assert.deepEqual( coreOf( { soil: town, well: null } ), [] );
	assert.equal( soilOf( { SOILNAME_1: null }, soils ), null );

} );

test( 'one column: the soil, the pipe at its depth, then the well below the soil', () => {

	const soil = soilOf( BOSE, soils ), [ well ] = wellsOf( WELL );
	const core = coreOf( { soil, well, pipes: [ { text: 'Water main, 200 mm', at: 1.2, colour: 0 } ] } );
	const down = soil.parts[ 0 ].layers.at( - 1 ).bottom, layers = core.filter( part => ! part.mark );
	layers.reduce( ( a, b ) => { assert.ok( b.top >= a.bottom - 1e-9, 'no layer over another' ); return b; } );
	near( layers.find( l => l.from === 'well' ).top, down );
	assert.deepEqual( core.filter( part => part.mark ).map( part => part.mark ), [ 'pipe', 'water' ] );
	assert.deepEqual( core.map( part => part.at ?? part.top ), core.map( part => part.at ?? part.top ).sort( ( a, b ) => a - b ) );

} );

test( 'a well no deeper than the soil survey gives way to the next that is', () => {

	const soil = soilOf( BOSE, soils ), [ well ] = wellsOf( WELL ), dug = { id: 1, layers: [ { top: 0, bottom: 1.2, text: 'Clay', stuff: 'clay' } ] };
	assert.equal( wellFor( [ dug, well ], soil ), well );
	assert.equal( wellFor( [ dug ], soil ), dug );
	assert.equal( wellFor( [ dug, well ], null ), dug );
	assert.equal( wellFor( [], soil ), null );

} );

test( 'a spot is in an area, but not in the hole of it', async () => {

	const square = ( a, b ) => [ [ a, a ], [ b, a ], [ b, b ], [ a, b ], [ a, a ] ].map( ( [ x, y ] ) => [ - 122.74 + x, 49.101 + y ] );
	const flood = { features: [ { id: 'a', geometry: { type: 'MultiPolygon', coordinates: [ [ square( 0, 0.012 ), square( 0.004, 0.008 ) ] ] }, properties: { FLOODPLAINS_BC_AREA_ID: 244 } } ] };
	assert.equal( areasOf( flood )[ 0 ].id, 244 );
	let asked = 0;
	const data = new GroundData( { fetcher: async address => { asked ++; if ( address.includes( 'layer=wells' ) ) return new Response( null, { status: 502 } ); return Response.json( address.includes( 'layer=flood' ) ? flood : address.includes( '/api/' ) ? { features: [] } : soils ); } } );
	const at = d => ( { lon: - 122.74 + d, lat: 49.101 + d } ), warn = console.warn;
	console.warn = () => {};
	assert.equal( data.state( 'flood', at( 0.002 ) ), 'asking' );
	data.near( at( 0.002 ), 50 );
	await new Promise( done => setTimeout( done, 60 ) );
	console.warn = warn;
	assert.equal( data.areas( 'flood', at( 0.002 ) ).length, 1 );
	assert.equal( data.areas( 'flood', at( 0.006 ) ).length, 0 );
	assert.equal( data.state( 'soil', at( 0.002 ) ), 'known' );
	assert.equal( data.state( 'wells', at( 0.002 ) ), 'failed' );
	const before = asked;
	data.near( at( 0.002 ), 50 );
	assert.equal( asked, before, 'neither what\'s here nor what just failed is asked for again' );

} );

test( 'the soil table is whole', () => {

	const rows = Object.values( soils );
	assert.ok( rows.length > 4000 );
	for ( const row of rows ) for ( const [ top, bottom ] of row[ 7 ] ) assert.ok( bottom > top && top >= 0 );

} );
