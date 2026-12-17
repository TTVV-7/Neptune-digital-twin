// node --test scripts/test-ifc-export.mjs: the IFC export (src/ifc-export.js) on Tom's C32 take-up
// model (scripts/fixtures/c32-pedestals.json): the STEP file's shape (header, every #ref written,
// strings and reals as STEP has them, GlobalIds 22 characters and the same each time), each pour its
// IFC class at its ELs, existing work cut for partial demo in two parts, every bar the editor places
// written once (and the takeoff's rebar mass), the anchor rods on the pedestals' tops and in the
// block's west face pointing in, and what isn't exported counted. Opened in IfcOpenShell as well
// when it's installed (IFC_PYTHON, a python with ifcopenshell): validated, every shape built.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { compressGuid, fileStem, guidOf, ifcOf, ifcSummary, real, str } from '../src/ifc-export.js';
import { extrudeWorks, isExtrudeItem, isPourItem, pourWorks } from '../src/pour-works.js';
import { embedConcrete, embedLine } from '../src/takeoff-design.js';
import { embedTakeoff, normaliseEmbed } from '../src/embed-design.js';

const C32 = JSON.parse( readFileSync( new URL( './fixtures/c32-pedestals.json', import.meta.url ), 'utf8' ) );
const TIME = new Date( '2026-12-14T16:00:00Z' );
const exportC32 = () => ifcOf( C32.items, { name: C32.name, datum: C32.datum, phases: C32.phases, time: TIME } );

// The DATA section as { id: { type, args (raw text) } }.
function entities( text ) {

	const out = new Map();
	for ( const line of text.split( '\n' ) ) {

		const m = /^#(\d+)=([A-Z0-9]+)\((.*)\);$/.exec( line );
		if ( m ) out.set( Number( m[ 1 ] ), { type: m[ 2 ], args: m[ 3 ] } );

	}

	return out;

}

const ofType = ( all, type ) => [ ...all.values() ].filter( e => e.type === type );
const nameOf = e => /^'[^']*',\$,'((?:[^']|'')*)'/.exec( e.args )?.[ 1 ];

test( 'STEP text: reals with their point, strings quoted and escaped, en dashes as \\X2\\', () => {

	assert.equal( real( 1 ), '1.' );
	assert.equal( real( - 0 ), '0.' );
	assert.equal( real( 0.0000001 ), '0.' );
	assert.equal( real( 3.8250000001 ), '3.825' );
	assert.equal( real( 1e21 ), '1.E+21' );
	assert.equal( str( 'it\'s' ), '\'it\'\'s\'' );
	assert.equal( str( 'a\\b' ), '\'a\\\\b\'' );
	assert.equal( str( 'Pour 1 – P1' ), '\'Pour 1 \\X2\\2013\\X0\\ P1\'' );
	assert.equal( str( null ), '$' );
	assert.equal( fileStem( 'B2D2 C32 Take-Up – Pedestals' ), 'b2d2-c32-take-up-pedestals' );

} );

test( 'GlobalIds: 22 characters of IFC\'s alphabet, the same key the same id, others different', () => {

	assert.equal( compressGuid( [ 0, 0, 0, 0 ] ), '0000000000000000000000' );
	// IfcOpenShell's guid.compress('ffffffffffffffffffffffffffffffff') is 3$$$$$$$$$$$$$$$$$$$$$.
	assert.equal( compressGuid( [ 0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff ] ), '3$$$$$$$$$$$$$$$$$$$$$' );
	// And guid.compress('123456789abcdef00fedcba987654321').
	assert.equal( compressGuid( [ 0x12345678, 0x9abcdef0, 0x0fedcba9, 0x87654321 ] ), '0ID5PuchpUy0$jowc7PKCX' );
	const a = guidOf( 'C32|element|i0gv8wzel' );
	assert.match( a, /^[0-3][0-9A-Za-z_$]{21}$/ );
	assert.equal( guidOf( 'C32|element|i0gv8wzel' ), a );
	assert.notEqual( guidOf( 'C32|element|i0gv8wzel ' ), a );
	// Exported twice: the same file.
	assert.equal( exportC32().text, exportC32().text );
	const guids = [ ...exportC32().text.matchAll( /^#\d+=IFC[A-Z]+\('([0-9A-Za-z_$]{22})'/gm ) ].map( m => m[ 1 ] );
	assert.equal( new Set( guids ).size, guids.length, 'every GlobalId once' );

} );

test( 'the file: IFC4 header, and every #ref it uses written', () => {

	const { text } = exportC32();
	assert.match( text, /^ISO-10303-21;\nHEADER;/ );
	assert.match( text, /FILE_SCHEMA\(\('IFC4'\)\);/ );
	assert.match( text, /END-ISO-10303-21;\n$/ );
	const all = entities( text );
	for ( const [ id, e ] of all ) for ( const m of e.args.matchAll( /#(\d+)/g ) ) assert.ok( all.has( Number( m[ 1 ] ) ) && Number( m[ 1 ] ) !== id, `#${ id } ${ e.type } refers to #${ m[ 1 ] }` );
	assert.equal( ofType( all, 'IFCPROJECT' ).length, 1 );
	assert.match( ofType( all, 'IFCSITE' )[ 0 ].args, /,3\.825,\$,\$$/, 'its RefElevation the datum' );
	assert.ok( /'Site point = EL 3\.825'/.test( ofType( all, 'IFCSITE' )[ 0 ].args ) );

} );

test( 'the pours: columns, the block and the extension at their ELs; existing work, its demo apart', () => {

	const out = exportC32();
	const all = entities( out.text );
	const columns = ofType( all, 'IFCCOLUMN' ).map( nameOf ).sort();
	assert.deepEqual( columns, [ 'P1-E', 'P1-W', 'P2-N', 'P2-S' ] );
	assert.deepEqual( ofType( all, 'IFCFOOTING' ).map( nameOf ).sort(), [ 'ANCHOR-BLK', 'CWT-EXT' ] );
	assert.deepEqual( ofType( all, 'IFCBUILDINGELEMENTPROXY' ).map( nameOf ).filter( n => n.startsWith( 'EX-' ) ).sort(), [ 'EX-ANCHOR-PED', 'EX-ANCHOR-PED demo', 'EX-CWT-FDN', 'EX-FDN', 'EX-GB-GRID4', 'EX-GB-SOUTH' ] );
	// Its statuses (Pset_*Common.Status).
	const statuses = ofType( all, 'IFCPROPERTYSINGLEVALUE' ).filter( e => e.args.startsWith( '\'Status\'' ) ).map( e => /IFCLABEL\('(\w+)'\)/.exec( e.args )[ 1 ] );
	assert.deepEqual( Object.fromEntries( [ 'NEW', 'EXISTING', 'DEMOLISH' ].map( s => [ s, statuses.filter( x => x === s ).length ] ) ), { NEW: 6, EXISTING: 5, DEMOLISH: 1 } );
	// The tiers' bottoms in EL: P2 and the block on the old foundation's top (EL 2.618), P1 on the
	// grade beams' (3.380), the block's second and third tiers at 3.380 and 5.125, CWT-EXT at 2.758,
	// and the old anchor pedestal's demo over its cut at 3.825.
	const bottoms = ofType( all, 'IFCEXTRUDEDAREASOLID' ).map( e => all.get( Number( /,#(\d+),#\d+,[\d.]+$/.exec( e.args )[ 1 ] ) ) ).map( p => all.get( Number( /^#(\d+)/.exec( p.args )[ 1 ] ) ).args );
	for ( const el of [ '2.618', '3.38', '5.125', '2.758', '3.825' ] ) assert.ok( bottoms.some( b => b === `(0.,0.,${ el })` ), `a solid from EL ${ el }` );
	// Concrete to pour: the four pedestals and the two blocks.
	const neat = C32.items.filter( i => isPourItem( i ) || isExtrudeItem( i ) ).reduce( ( s, i ) => s + ( isPourItem( i ) ? pourWorks( i, C32.items ) : extrudeWorks( i, C32.items ) ).shape.volume, 0 );
	assert.ok( Math.abs( out.counts.concreteM3 - neat ) < 1e-3, `${ out.counts.concreteM3 } m³` );
	assert.equal( out.counts.elements, 12 );

} );

test( 'the bars: every one the editor places, once, at its size; the takeoff\'s mass', () => {

	const out = exportC32();
	const all = entities( out.text );
	let runs = 0, kg = 0;
	for ( const item of C32.items ) {

		if ( isPourItem( item ) || isExtrudeItem( item ) ) {

			const design = isPourItem( item ) ? pourWorks( item, C32.items ) : extrudeWorks( item, C32.items );
			runs += design.rebar.bars.reduce( ( s, b ) => s + b.runs.length, 0 );
			kg += design.rebar.total;

		} else if ( item.kind === 'embed' ) {

			const take = embedTakeoff( normaliseEmbed( item.params ), embedConcrete( item, C32.items ) );
			const line = embedLine( take );
			kg += line.rebarKg;
			runs += take.bars ? take.bars.count : 0;

		}

	}

	const bars = ofType( all, 'IFCREINFORCINGBAR' );
	assert.equal( bars.length, runs );
	assert.equal( out.counts.bars, runs );
	// Within 1 % of the takeoff's (the bars' lengths as drawn, the takeoff's as listed).
	assert.ok( Math.abs( out.counts.rebarKg - kg ) / kg < 0.01, `${ out.counts.rebarKg } kg against ${ kg }` );
	// Their kinds: ties, dowels and the main bars; 20M at 19.5 mm.
	const types = bars.map( b => /\.(\w+)\.,\.DEFORMED\.$/.exec( b.args )[ 1 ] );
	assert.ok( types.includes( 'LIGATURE' ) && types.includes( 'ANCHORING' ) && types.includes( 'MAIN' ) );
	assert.ok( bars.some( b => /'20M',\$,'CSA G30\.18 Gr 400',0\.0195,/.test( b.args ) || /,0\.0195,/.test( b.args ) ) );
	// One assembly of bars a pour.
	const units = ofType( all, 'IFCELEMENTASSEMBLY' ).filter( e => e.args.endsWith( '.REINFORCEMENT_UNIT.' ) ).map( nameOf ).sort();
	assert.deepEqual( units, [ 'ANCHOR-BLK rebar', 'CWT-EXT rebar', 'P1-E rebar', 'P1-W rebar', 'P2-N rebar', 'P2-S rebar' ] );

} );

test( 'anchor rods: on the pedestals\' tops standing up, in the block\'s west face running east into it', () => {

	const out = exportC32();
	const all = entities( out.text );
	const rods = ofType( all, 'IFCMECHANICALFASTENER' );
	assert.equal( rods.length, 8 + 6 + 4 + 16 );
	assert.ok( rods.every( r => r.args.endsWith( '.ANCHORBOLT.' ) ) );
	const runOf = rod => {

		const product = all.get( Number( /,#(\d+),'[^']*',[\d.]+,[\d.]+,\.ANCHORBOLT\.$/.exec( rod.args )[ 1 ] ) );
		const rep = all.get( Number( /^\$,\$,\(#(\d+)\)$/.exec( product.args )[ 1 ] ) );
		const disk = all.get( Number( /\(#(\d+)\)$/.exec( rep.args )[ 1 ] ) );
		const line = all.get( Number( /^#(\d+)/.exec( disk.args )[ 1 ] ) );
		return [ ...line.args.matchAll( /#(\d+)/g ) ].map( m => /^\((.*)\)$/.exec( all.get( Number( m[ 1 ] ) ).args )[ 1 ].split( ',' ).map( Number ) );

	};

	const sheave = rods.filter( r => nameOf( r ).startsWith( 'AR-SHEAVE' ) );
	assert.equal( sheave.length, 6 );
	for ( const rod of sheave ) {

		const [ a, b ] = runOf( rod );
		// From 225 mm inside the west face (E 1.25) to its nut outside it, level.
		assert.ok( Math.abs( a[ 0 ] - ( 1.25 + 0.225 ) ) < 1e-3 && b[ 0 ] < 1.25, `${ a } → ${ b }` );
		assert.ok( Math.abs( a[ 2 ] - b[ 2 ] ) < 1e-6 );

	}

	const leg = rods.filter( r => nameOf( r ).startsWith( 'AR-LEG-P2N' ) );
	for ( const rod of leg ) {

		const [ a, b ] = runOf( rod );
		// Down 200 mm into P2-N's top (EL 3.825), up through its plate.
		assert.ok( Math.abs( a[ 2 ] - ( 3.825 - 0.2 ) ) < 1e-3 && b[ 2 ] > 3.825 + 0.15 && a[ 0 ] === b[ 0 ] && a[ 1 ] === b[ 1 ], `${ a } → ${ b }` );

	}

	assert.equal( out.counts.plates, 6 );
	assert.equal( out.counts.grout, 4 );

} );

test( 'what isn\'t exported: counted, the summary says so', () => {

	const out = ifcOf( [ ...C32.items, { kind: 'section', params: { label: 'A' } }, { kind: 'trench', params: {} }, { url: 'models/truck.glb', name: 'Truck' } ], { name: 'x' } );
	assert.deepEqual( out.skipped, { section: 1, trench: 1, item: 1 } );
	assert.match( ifcSummary( out ), /^12 concrete elements, \d+ bars \([\d,]+ kg\), 34 anchor rods, 6 plates; not in IFC: 1 trench, 1 item$/ );
	assert.equal( ifcOf( [], { name: 'empty' } ).counts.elements, 0 );

} );

// A 2 x 3 x 1 m box at east 10, north 5, level 2, as Manifold's getMesh() gives it (outward).
function boxBody() {

	const [ x0, x1, y0, y1, z0, z1 ] = [ 9, 11, 3.5, 6.5, 2, 3 ];
	const v = [ [ x0, y0, z0 ], [ x1, y0, z0 ], [ x1, y1, z0 ], [ x0, y1, z0 ], [ x0, y0, z1 ], [ x1, y0, z1 ], [ x1, y1, z1 ], [ x0, y1, z1 ] ];
	const quads = [ [ 0, 3, 2, 1 ], [ 4, 5, 6, 7 ], [ 0, 1, 5, 4 ], [ 1, 2, 6, 5 ], [ 2, 3, 7, 6 ], [ 3, 0, 4, 7 ] ];
	const triVerts = quads.flatMap( ( [ a, b, c, d ] ) => [ a, b, c, a, c, d ] );
	return { name: 'Box', mesh: { numProp: 3, vertProperties: Float32Array.from( v.flat() ), triVerts: Uint32Array.from( triVerts ) } };

}

const SOLID = { kind: 'solid', id: 'solid-1', east: 10, north: 5, params: { label: 'Plinth', shape: 'extrude' } };

test( 'solids: a faceted B-rep of their faces at their ELs, with their volume; without a mesh, skipped', () => {

	const out = ifcOf( [ SOLID ], { name: 'solids', datum: 100, bodies: new Map( [ [ SOLID, boxBody() ] ] ) } );
	assert.equal( out.counts.solids, 1 );
	assert.deepEqual( out.skipped, {} );
	assert.equal( ( out.text.match( /=IFCFACE\(/g ) ?? [] ).length, 6, 'a face per side, its triangles joined' );
	assert.match( out.text, /IFCFACETEDBREP\(/ );
	assert.match( out.text, /IFCBUILDINGELEMENTPROXY\('[^']+',\$,'Plinth'/ );
	assert.match( out.text, /IFCCARTESIANPOINT\(\(9\.,3\.5,102\.\)\)/ );
	assert.match( out.text, /IFCQUANTITYVOLUME\('NetVolume',\$,\$,6\.,\$\)/ );
	assert.match( ifcSummary( out ), /1 solid/ );
	assert.deepEqual( ifcOf( [ SOLID ], { name: 'x' } ).skipped, { solid: 1 } );

} );

// IfcOpenShell, where it's installed: validated (schema and rules), every shape built.
const PYTHON = process.env.IFC_PYTHON;
test( 'IfcOpenShell opens it: valid, every shape built', { skip: ! PYTHON && 'IFC_PYTHON (a python with ifcopenshell) not set' }, () => {

	const dir = mkdtempSync( join( tmpdir(), 'ifc-' ) );
	try {

		const file = join( dir, 'c32.ifc' );
		const c32 = exportC32();
		const solid = ifcOf( [ SOLID ], { name: 'solids', bodies: new Map( [ [ SOLID, boxBody() ] ] ) } );
		writeFileSync( file, c32.text );
		writeFileSync( join( dir, 'solid.ifc' ), solid.text );
		const script = [
			'import sys, ifcopenshell, ifcopenshell.validate, ifcopenshell.geom',
			'f = ifcopenshell.open(sys.argv[1])',
			'log = ifcopenshell.validate.json_logger()',
			'ifcopenshell.validate.validate(f, log, express_rules=True)',
			's = ifcopenshell.geom.settings()',
			'n = 0',
			'for e in f.by_type("IfcProduct"):',
			'    if e.Representation: ifcopenshell.geom.create_shape(s, e); n += 1',
			'print(len(log.statements), n)',
		].join( '\n' );
		const [ issues, shapes ] = execFileSync( PYTHON, [ '-c', script, file ], { encoding: 'utf8' } ).trim().split( ' ' ).map( Number );
		assert.equal( issues, 0 );
		assert.ok( shapes > 400, `${ shapes } shapes` );
		const [ solidIssues, solidShapes ] = execFileSync( PYTHON, [ '-c', script, join( dir, 'solid.ifc' ) ], { encoding: 'utf8' } ).trim().split( ' ' ).map( Number );
		assert.equal( solidIssues, 0 );
		assert.equal( solidShapes, 1 );

	} finally {

		rmSync( dir, { recursive: true, force: true } );

	}

} );
