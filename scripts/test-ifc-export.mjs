// node --test scripts/test-ifc-export.mjs: the IFC export (src/ifc-export.js) on Tom's C32 take-up
// model (scripts/fixtures/c32-pedestals.json): the STEP file's shape (header, every #ref written,
// strings and reals as STEP has them, GlobalIds 22 characters and the same each time), each pour its
// IFC class at its ELs, existing work cut for partial demo in two parts, every bar the editor places
// written once (and the takeoff's rebar mass), the anchor rods on the pedestals' tops and in the
// block's west face pointing in, equipment (src/ifc-shapes.js) as its model's triangles where it
// stands in the editor, written once for each model, and what isn't exported counted. Opened in IfcOpenShell as well
// when it's installed (IFC_PYTHON, a python with ifcopenshell): validated, every shape built.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { BoxGeometry, Color, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import { loadSimplifier, shapesOf } from '../src/ifc-shapes.js';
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

// A stand-in for something placed, as models.js has it: a pivot where it stands, its model in it.
function placedAt( { east, north, up, heading, pitch = 0, scale = 1, url = 'library/truck.glb', kind = null, content } ) {

	const pivot = new Group();
	pivot.position.set( - east, up, north );
	pivot.rotation.set( pitch * Math.PI / 180, Math.PI - heading * Math.PI / 180, 0, 'YXZ' );
	pivot.scale.setScalar( scale );
	pivot.add( content );
	return { pivot, url: kind ? undefined : url, kind, state: { scale } };

}

// A truck: a yellow body 2 x 1 x 6 m, a red cab at its front (-z) standing 3 m, and an editor-only ring.
function truck() {

	const group = new Group();
	const body = new Mesh( new BoxGeometry( 2, 1, 6 ), new MeshStandardMaterial( { color: 0xf0c020 } ) );
	body.position.y = 0.5;
	const cab = new Mesh( new BoxGeometry( 2, 2, 1.5 ), new MeshStandardMaterial( { color: 0xc02020 } ) );
	cab.position.set( 0, 2, - 2.25 );
	const ring = new Mesh( new BoxGeometry( 40, 0.1, 40 ), new MeshStandardMaterial() );
	ring.userData.noCollide = true;
	const hidden = new Mesh( new BoxGeometry( 50, 50, 50 ), new MeshStandardMaterial() );
	hidden.visible = false;
	group.add( body, cab, ring, hidden );
	return group;

}

const inFrame = ( { o, x, z }, p ) => {

	const y = [ z[ 1 ] * x[ 2 ] - z[ 2 ] * x[ 1 ], z[ 2 ] * x[ 0 ] - z[ 0 ] * x[ 2 ], z[ 0 ] * x[ 1 ] - z[ 1 ] * x[ 0 ] ];
	return [ 0, 1, 2 ].map( k => o[ k ] + p[ 0 ] * x[ k ] + p[ 1 ] * y[ k ] + p[ 2 ] * z[ k ] );

};

const near = ( a, b, by, saying ) => a.forEach( ( v, k ) => assert.ok( Math.abs( v - b[ k ] ) < by, `${ saying }: ${ a } against ${ b }` ) );

test( 'equipment\'s shape: its shown meshes by colour in its own frame, landing where the editor draws it', () => {

	const one = placedAt( { east: 10, north: 20, up: 2, heading: 90, content: truck() } );
	const two = placedAt( { east: - 5, north: 3, up: 0, heading: 30, pitch: 8, content: truck() } );
	const big = placedAt( { east: 0, north: 0, up: 0, heading: 0, scale: 2, content: truck() } );
	const shapes = shapesOf( [ one, two, big ] );
	const { shape, frame, copies } = shapes.get( one );
	assert.equal( copies, null );
	assert.equal( shape, shapes.get( two ).shape, 'the same item placed again is the same shape' );
	assert.notEqual( shape, shapes.get( big ).shape );
	near( shape.size, [ 2, 6, 3 ], 1e-3, 'right, ahead and up' );
	near( shapes.get( big ).shape.size, [ 4, 12, 6 ], 1e-3, 'at its scale' );
	assert.equal( shape.sets.length, 2, 'a face set a colour' );
	assert.deepEqual( shape.sets.map( s => s.tris.length ), [ 12, 12 ] );
	// Heading 90: its front (its cab) to the east.
	const red = shape.sets.find( s => s.colour[ 0 ] > 0.6 && s.colour[ 1 ] < 0.2 );
	const cab = red.points.map( p => inFrame( frame, p ) );
	near( [ Math.max( ...cab.map( p => p[ 0 ] ) ), Math.max( ...cab.map( p => p[ 1 ] ) ), Math.max( ...cab.map( p => p[ 2 ] ) ) ], [ 13, 21, 5 ], 1e-3, 'the cab' );
	// Every corner where the scene has it, tilted too, and its faces outward.
	for ( const entry of [ one, two, big ] ) {

		const { shape, frame } = shapes.get( entry );
		const corners = [];
		entry.pivot.traverse( o => {

			if ( ! o.isMesh || ! o.visible || o.userData.noCollide ) return;
			for ( let i = 0; i < o.geometry.attributes.position.count; i ++ ) {

				const v = new Vector3().fromBufferAttribute( o.geometry.attributes.position, i ).applyMatrix4( o.matrixWorld );
				corners.push( [ - v.x, v.z, v.y ] );

			}

		} );
		for ( const { points, tris } of shape.sets ) {

			const middle = points.reduce( ( s, p ) => s.map( ( v, k ) => v + p[ k ] / points.length ), [ 0, 0, 0 ] );
			for ( const p of points.map( p => inFrame( frame, p ) ) ) assert.ok( corners.some( c => Math.hypot( ...c.map( ( v, k ) => v - p[ k ] ) ) < 1e-3 ), `a corner at ${ p }` );
			for ( const [ a, b, c ] of tris.map( t => t.map( i => new Vector3( ...points[ i ] ) ) ) ) {

				const out = b.clone().sub( a ).cross( c.clone().sub( a ) );
				assert.ok( out.dot( a.clone().sub( new Vector3( ...middle ) ) ) > 0, 'faces out' );

			}

		}

	}

} );

test( 'a heavy model is thinned, its size kept', async () => {

	const mesh = new Mesh( new SphereGeometry( 5, 300, 150 ), new MeshStandardMaterial( { color: new Color( 0.5, 0.5, 0.5 ) } ) );
	const { shape } = shapesOf( [ placedAt( { east: 0, north: 0, up: 0, heading: 0, content: mesh } ) ], { simplifier: await loadSimplifier() } ).values().next().value;
	const tris = shape.sets.reduce( ( s, { tris } ) => s + tris.length, 0 );
	assert.ok( tris > 200 && tris < 9000, `${ tris } triangles of 89,400` );
	near( shape.size, [ 10, 10, 10 ], 0.1, 'its size' );

} );

// Two trucks, a truck of another size and a row of three barriers, as ifc-export-button.js gives them.
function equipment() {

	const barrier = new InstancedMesh( new BoxGeometry( 0.6, 0.8, 3 ), new MeshStandardMaterial( { color: 0xbbbbbb } ), 3 );
	const spots = [ [ 0, 0, 0, 0 ], [ 0, 0.1, - 3, 0 ], [ 1.5, 0.2, - 5.5, - Math.PI / 2 ] ];
	spots.forEach( ( [ x, y, z, turn ], i ) => barrier.setMatrixAt( i, new Matrix4().makeRotationFromEuler( new Euler( 0, turn, 0 ) ).setPosition( x, y + 0.4, z ) ) );
	const entries = [
		placedAt( { east: 10, north: 20, up: 2, heading: 90, content: truck() } ),
		placedAt( { east: - 5, north: 3, up: 0, heading: 30, pitch: 8, content: truck() } ),
		placedAt( { east: 40, north: 0, up: 0, heading: 0, kind: 'row', content: barrier } ),
	];
	const items = [
		{ name: 'Dump truck', library: 'dump-truck', url: 'library/truck.glb', east: 10, north: 20, heading: 90, phases: { from: 'p1' } },
		{ name: 'Dump truck', library: 'dump-truck', url: 'library/truck.glb', east: - 5, north: 3, heading: 30 },
		{ name: 'Row', kind: 'row', params: { item: 'jersey-barrier' }, east: 40, north: 0, heading: 0 },
	];
	const drawn = shapesOf( entries, { isRow: e => e.kind === 'row' } );
	const shapes = new Map( items.map( ( item, i ) => [ item, { ...drawn.get( entries[ i ] ), category: i < 2 ? 'Vehicles' : 'Barriers & fencing' } ] ) );
	return { items, shapes };

}

const exportEquipment = ( { items, shapes }, options = {} ) => ifcOf( items, { name: 'yard', datum: 100, shapes, phases: [ { id: 'p1', name: 'Dig' } ], time: TIME, ...options } );

test( 'equipment in the file: a proxy each, its triangles once, at its EL; a row its copies', () => {

	const kit = equipment();
	const out = exportEquipment( kit );
	const all = entities( out.text );
	for ( const [ id, e ] of all ) for ( const m of e.args.matchAll( /#(\d+)/g ) ) assert.ok( all.has( Number( m[ 1 ] ) ), `#${ id } ${ e.type } refers to #${ m[ 1 ] }` );
	assert.equal( out.counts.equipment, 5 );
	assert.deepEqual( out.skipped, {} );
	assert.equal( ifcSummary( out ), '5 equipment and other models' );
	assert.deepEqual( ofType( all, 'IFCBUILDINGELEMENTPROXY' ).map( nameOf ), [ 'Dump truck', 'Dump truck', 'Row' ] );
	assert.equal( ofType( all, 'IFCREPRESENTATIONMAP' ).length, 2, 'the trucks one shape' );
	assert.equal( ofType( all, 'IFCMAPPEDITEM' ).length, 5 );
	assert.equal( ofType( all, 'IFCTRIANGULATEDFACESET' ).length, 3 );
	assert.match( out.text, /IFCCARTESIANPOINT\(\(10\.,20\.,102\.\)\)/, 'its EL' );
	assert.match( out.text, /'OverallLength',\$,IFCPOSITIVELENGTHMEASURE\(6\.\)/ );
	assert.match( out.text, /'LibraryItem',\$,IFCLABEL\('jersey-barrier'\)/ );
	assert.match( out.text, /'PhaseFrom',\$,IFCLABEL\('Dig'\)/ );
	// The first taken out: the others keep their GlobalIds.
	const ids = text => [ ...text.matchAll( /=IFCBUILDINGELEMENTPROXY\('([^']+)'/g ) ].map( m => m[ 1 ] );
	assert.deepEqual( ids( exportEquipment( { ...kit, items: kit.items.slice( 1 ) } ).text ), ids( out.text ).slice( 1 ) );
	// Two of a thing on one spot: an id each. With concrete too: both counted. No shape: skipped.
	const twice = exportEquipment( { items: [ kit.items[ 0 ], kit.items[ 0 ] ], shapes: kit.shapes } );
	assert.equal( new Set( ids( twice.text ) ).size, 2 );
	assert.match( ifcSummary( exportEquipment( { items: [ ...C32.items, ...kit.items ], shapes: kit.shapes } ) ), /^12 concrete elements, .*, 5 equipment and other models$/ );
	assert.deepEqual( ifcOf( kit.items, { name: 'x' } ).skipped, { item: 2, row: 1 } );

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
		writeFileSync( join( dir, 'yard.ifc' ), exportEquipment( equipment() ).text );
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
		const [ yardIssues, yardShapes ] = execFileSync( PYTHON, [ '-c', script, join( dir, 'yard.ifc' ) ], { encoding: 'utf8' } ).trim().split( ' ' ).map( Number );
		assert.equal( yardIssues, 0 );
		assert.equal( yardShapes, 3 );
		// Where IfcOpenShell puts them: the first truck's box, and the row's.
		const boxes = [
			'import sys, json, ifcopenshell, ifcopenshell.geom',
			'f = ifcopenshell.open(sys.argv[1])',
			's = ifcopenshell.geom.settings()',
			's.set("use-world-coords", True)',
			'out = []',
			'for e in f.by_type("IfcBuildingElementProxy"):',
			'    v = ifcopenshell.geom.create_shape(s, e).geometry.verts',
			'    out.append([[round(m(v[k::3]), 3) for k in range(3)] for m in (min, max)])',
			'print(json.dumps(out))',
		].join( '\n' );
		const [ first, , row ] = JSON.parse( execFileSync( PYTHON, [ '-c', boxes, join( dir, 'yard.ifc' ) ], { encoding: 'utf8' } ) );
		near( first.flat(), [ 7, 19, 102, 13, 21, 105 ], 2e-3, 'the truck' );
		// Two along the row, 3 m long, and one across its end, on its right.
		near( row.flat(), [ 39.7, - 1.5, 100, 43, 5.8, 101 ], 2e-3, 'the row' );

	} finally {

		rmSync( dir, { recursive: true, force: true } );

	}

} );
