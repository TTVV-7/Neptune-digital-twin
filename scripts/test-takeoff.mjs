// Anchor rods (src/embed-design.js), a pour's dowels into an item and its grout (src/pour-works.js),
// and the takeoff (src/takeoff-design.js) the MCP's takeoff tool and the editor's Takeoff button give.
// node --test scripts/test-takeoff.mjs

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMBED, embedTakeoff, nextEmbedLabel, normaliseEmbed, rodSpots, saveEmbed } from '../src/embed-design.js';
import { ADHESIVE_WASTE, adhesiveFor, epoxyDowels } from '../src/dowel-design.js';
import { pourWorks } from '../src/pour-works.js';
import { TRUCK_M3, embedLine, linesOf, rowOut, takeoff, tabulate } from '../src/takeoff-design.js';

const square = ( w, l = w ) => [ [ - w / 2, - l / 2 ], [ w / 2, - l / 2 ], [ w / 2, l / 2 ], [ - w / 2, l / 2 ] ];

test( 'embeds: defaults save as nothing; a bolt circle starts at its front, clockwise', () => {

	assert.deepEqual( saveEmbed( normaliseEmbed( {} ) ), {} );
	const p = normaliseEmbed( { count: 4, diameter: 0.4 } );
	assert.deepEqual( rodSpots( p ), [ [ 0, 0.2 ], [ 0.2, 0 ], [ 0, - 0.2 ], [ - 0.2, 0 ] ] );
	assert.equal( rodSpots( normaliseEmbed( { pattern: 'grid', rows: 2, cols: 3, spacingX: 0.2, spacingY: 0.3 } ) ).length, 6 );
	assert.equal( nextEmbedLabel( [ 'AR1', 'AR4', 'x' ] ), 'AR5' );
	const changed = { label: 'AR2', size: '1"', pattern: 'grid', diameter: 0.5, count: 6, rows: 3, cols: 3, spacingX: 0.25, spacingY: 0.2, projection: 0.2, embed: 0.45, sleeveDia: 0.05, sleeveLength: 0.25, template: false, plateWidth: 0.5, plateLength: 0.6, plateThickness: 0.032, grout: 0.03, on: 'iabc', top: 1.25 };
	assert.deepEqual( saveEmbed( normaliseEmbed( changed ) ), changed );

} );

test( 'embeds: rod list, hardware, grout under the plate and checks; drilled into existing work', () => {

	const p = normaliseEmbed( { label: 'AR1', size: '3/4"', count: 4, diameter: 0.3, embed: 0.3, projection: 0.15, plateWidth: 0.4, plateLength: 0.4, grout: 0.025 } );
	const cast = embedTakeoff( p, { label: 'F1', rings: [ square( 1.5 ) ], depth: 0.6, existing: false } );
	assert.equal( cast.rods.length, 1 );
	assert.deepEqual( { mark: cast.rods[ 0 ].mark, count: cast.rods[ 0 ].count, length: cast.rods[ 0 ].length }, { mark: 'AR1-1', count: 4, length: 0.49 } );
	// A nut and washer on top, a levelling nut and washer under the plate, a heavy hex nut and plate
	// washer on the embedded end.
	assert.equal( cast.nuts, 12 );
	assert.equal( cast.template, 1 );
	assert.ok( Math.abs( cast.grout.volume - 0.5 * 0.5 * 0.025 ) < 1e-9 );
	assert.equal( cast.grout.bags, 1 );
	assert.ok( ! cast.flags.some( f => f.level !== 'note' ), JSON.stringify( cast.flags ) );
	// Grout on the pour's top as well as under the plate: the plate's is the grout there, said in a
	// note (the pour's own isn't drawn or counted: pour-works.js groutOf).
	const twice = embedTakeoff( p, { label: 'P1', rings: [ square( 1.5 ) ], depth: 0.6, existing: false, grout: 0.025 } );
	assert.ok( ! twice.flags.some( f => f.id === 'grout-twice' ) );
	const said = twice.flags.find( f => f.id === 'grout-plate' );
	assert.equal( said.level, 'note' );
	assert.match( said.text, /^P1's own 25 mm of grout on its top isn't drawn or counted: the plate's grout \(25 mm\) is the grout there/ );
	// In an ACI pour the sizes are in inches.
	const imperial = embedTakeoff( p, { label: 'P1', rings: [ square( 1.5 ) ], depth: 0.6, existing: false, grout: 0.025, code: 'aci' } );
	assert.match( imperial.flags.find( f => f.id === 'rods' ).text, /anchor rods 19-1\/4 in long \(11-3\/4 in embedded, 5-7\/8 in out/ );
	assert.ok( ! imperial.flags.some( f => / mm\b/.test( f.text ) && f.id !== 'rods' ), imperial.flags.map( f => f.text ).join( ' | ' ) );
	// Too near the edge, too shallow, too deep for the pour.
	const tight = embedTakeoff( normaliseEmbed( { count: 4, diameter: 1.4, embed: 0.15 } ), { label: 'F1', rings: [ square( 1.5 ) ], depth: 0.2, existing: false } );
	assert.deepEqual( tight.flags.filter( f => f.level !== 'note' ).map( f => f.id ).sort(), [ 'embed-deep', 'embed-edge', 'embed-short' ] );
	assert.ok( embedTakeoff( normaliseEmbed( { diameter: 3 } ), { label: 'F1', rings: [ square( 1.5 ) ], depth: 0.6 } ).flags.some( f => f.id === 'embed-outside' && f.level === 'stop' ) );
	// Into existing concrete: drilled and epoxied, a GPR scan.
	const drilled = embedTakeoff( p, { label: 'E1', rings: [ square( 1.5 ) ], depth: 1, existing: true } );
	assert.equal( drilled.template, 0 );
	assert.equal( drilled.hole.mm, 23 );
	assert.ok( drilled.adhesive.cartridges >= 1 );
	assert.match( drilled.flags.find( f => f.id === 'embed-existing' ).text, /GPR scan/ );
	assert.match( drilled.flags.find( f => f.id === 'embed-design' ).source, /ACI 318-19 Chapter 17.*CSA A23\.3-19 Annex D/ );

} );

test( 'embeds: post-installed into new concrete (install), cast in only where it can be; saved only when set', () => {

	// Old layouts: no install or adhesive saved, and none read back.
	assert.deepEqual( saveEmbed( normaliseEmbed( { label: 'AR1' } ) ), { label: 'AR1' } );
	assert.deepEqual( saveEmbed( normaliseEmbed( { install: 'post-installed', adhesive: 'HIT-RE500' } ) ), { install: 'post-installed', adhesive: 'HIT-RE500' } );
	assert.equal( normaliseEmbed( { install: 'glued' } ).install, '' );
	const pedestal = { label: 'P1', rings: [ square( 1.2 ) ], depth: 1.5, existing: false };
	// HIT-RE500 V3, embedded 200, 4 × M20 into a new pedestal.
	const p = normaliseEmbed( { label: 'AR1', size: 'M20', count: 4, diameter: 0.5, embed: 0.2, projection: 0.1, install: 'post-installed', adhesive: 'HIT-RE500' } );
	const post = embedTakeoff( p, pedestal );
	assert.equal( post.install, 'post-installed' );
	assert.equal( post.template, 0 );
	// No heavy hex nut on the embedded end: a nut and washer on top only.
	assert.deepEqual( [ post.nuts, post.washers ], [ 4, 4 ] );
	assert.deepEqual( [ post.hole.mm, post.hole.depth, post.hole.count ], [ 24, 0.2, 4 ] );
	assert.equal( post.adhesive.key, 'HIT-RE500' );
	assert.equal( post.adhesive.cartridge, 500 );
	assert.equal( post.rods[ 0 ].length, 0.34 );
	const ids = post.flags.map( f => f.id );
	assert.ok( ! ids.includes( 'embed-existing' ), 'no GPR into new concrete' );
	assert.ok( ! post.flags.some( f => /GPR/.test( f.text ) ) );
	assert.match( post.flags.find( f => f.id === 'embed-post' ).text, /4 holes 24 mm across, 200 mm deep; about \d+ mL of adhesive a hole, \d+ mL in all: 1 × 500 mL cartridge of Hilti HIT-RE 500 V3 epoxy/ );
	assert.match( post.flags.find( f => f.id === 'embed-cure' ).text, /about 7 h at 20 °C.*verify/ );
	assert.match( post.flags.find( f => f.id === 'embed-age' ).text, /21 days/ );
	assert.match( post.flags.find( f => f.id === 'embed-age' ).source, /ACI 318-19 17\.2\.2/ );
	assert.match( post.flags.find( f => f.id === 'rods' ).text, /post-installed.*threaded full length/ );
	// The takeoff: holes and cartridges.
	const line = embedLine( post );
	assert.equal( line.holes, 4 );
	assert.ok( line.cartridges[ '500 mL HIT-RE500' ] > 0 );
	// Default: cast into new (no holes), post-installed into existing (GPR, no age note).
	assert.equal( embedLine( embedTakeoff( normaliseEmbed( {} ), pedestal ) ).holes, 0 );
	const old = embedTakeoff( normaliseEmbed( { adhesive: 'HIT-HY200' } ), { ...pedestal, existing: true } );
	assert.deepEqual( [ old.install, old.adhesive.cartridge ], [ 'post-installed', 330 ] );
	assert.ok( old.flags.some( f => f.id === 'embed-existing' && /GPR/.test( f.text ) ) );
	assert.ok( ! old.flags.some( f => f.id === 'embed-age' ) );
	// Cast in, into existing work: can't be.
	assert.ok( embedTakeoff( normaliseEmbed( { install: 'cast-in' } ), { ...pedestal, existing: true } ).flags.some( f => f.id === 'embed-cast-existing' && f.level === 'stop' ) );

} );

test( 'adhesive: (hole less bar) × depth, 15 % over, whole cartridges of the one chosen', () => {

	const a = adhesiveFor( { hole: { mm: 20 }, rod: 0.016, embed: 0.2, count: 10 }, 'HIT-RE500' );
	const perHole = Math.PI / 4 * ( 0.02 ** 2 - 0.016 ** 2 ) * 0.2 * ADHESIVE_WASTE * 1e6;
	assert.equal( ADHESIVE_WASTE, 1.15 );
	assert.ok( Math.abs( a.perHole - perHole ) < 1e-9 );
	assert.equal( a.cartridge, 500 );
	assert.equal( a.cartridges, Math.ceil( perHole * 10 / 500 ) );
	assert.equal( adhesiveFor( { hole: { mm: 20 }, rod: 0.016, embed: 0.2, count: 1 }, 'nonsense' ).key, 'epoxy' );

} );

// A pedestal against two existing blocks, dowelled into its footing (cast in) and grouted, with
// anchor rods in its top; a block to demolish.
const layout = () => [
	{ id: 'e1', kind: 'existing-structure', east: - 0.75, north: 0, heading: 0, params: { label: 'E1', points: square( 0.5, 1 ), levelBy: 'level', bottom: 0, height: 1 } },
	{ id: 'e2', kind: 'existing-structure', east: 0.75, north: 0, heading: 0, params: { label: 'E2', points: square( 0.5, 1 ), levelBy: 'level', bottom: 0, height: 1 } },
	{ id: 'e3', kind: 'existing-structure', east: 10, north: 0, heading: 0, params: { label: 'E3', status: 'demo', points: square( 1 ), height: 0.5 } },
	{ id: 'f1', kind: 'footing', east: 0, north: 0, heading: 0, params: { label: 'F1', shape: 'pad', width: 1, length: 1, depth: 0.5, levelBy: 'level', bottom: - 0.5, pour: 'Pour 1' } },
	{ id: 'c1', kind: 'column', east: 0, north: 0, heading: 0, params: { label: 'C1', width: 1, height: 1, levelBy: 'footing', on: 'f1', against: [ 2, 4 ], faceOrder: 'front', dowelFace: 'top', dowelCount: 4, dowelInto: 'f1', pour: 'Pour 2', grout: 0.025 } },
	{ id: 'a1', kind: EMBED, east: 0, north: 0, heading: 0, params: { label: 'AR1', on: 'c1', count: 4, diameter: 0.4, plateWidth: 0.5, plateLength: 0.5, grout: 0.03 } },
];

test( 'pour works: against two items, cast-in dowels into its footing, grout on its top', () => {

	const items = layout();
	const works = pourWorks( items[ 4 ], items );
	assert.deepEqual( works.plan.against.faces, [ 2, 4 ] );
	assert.deepEqual( works.touching.map( t => [ t.label, t.faces ] ), [ [ 'E1', [ 4 ] ], [ 'E2', [ 2 ] ] ] );
	const cast = works.rebar.dowels.filter( g => g.cast );
	assert.equal( cast.reduce( ( n, g ) => n + g.count, 0 ), 4 );
	// The dowels given are the only ones into the footing: not on top of the column's own L dowels
	// (one beside each vertical), which doubled them.
	assert.ok( ! works.rebar.bars.some( b => b.where.startsWith( 'dowels into the pad' ) ), works.rebar.bars.map( b => b.where ).join( '; ' ) );
	assert.ok( ! works.flags.some( f => f.id === 'dowel-compression' ) );
	const own = pourWorks( { ...items[ 4 ], params: { ...items[ 4 ].params, dowelFace: '', dowelCount: 0, dowelInto: '' } }, items );
	assert.equal( own.rebar.bars.filter( b => b.where.startsWith( 'dowels into the pad' ) ).reduce( ( n, b ) => n + b.count, 0 ), 8, 'none given: one beside each of its 8 verticals' );
	assert.ok( ! works.plan.flags.some( f => [ 'clamp-size', 'clamp-load', 'no-spacing' ].includes( f.id ) && /face [24]\b/.test( f.text ) ) );
	// AR1's plate is grouted on it: that's the grout there, C1's own isn't drawn or counted.
	assert.deepEqual( [ works.grout.volume, works.grout.bags, works.grout.under ], [ 0, 0, [ 'AR1' ] ] );
	assert.match( works.flags.find( f => f.id === 'grout-under-plate' ).text, /^Its own 25 mm of grout on its top isn't drawn or counted: the grout under AR1's base plate is the grout there/ );
	// Without the rods, its own grout counts.
	const bare = pourWorks( items[ 4 ], items.filter( item => item.kind !== EMBED ) );
	assert.ok( Math.abs( bare.grout.volume - 0.025 ) < 1e-9 );
	assert.equal( bare.grout.bags, 3 );

} );

test( 'pour works: a column set on a pad it isn\'t over any more stands on the ground, flagged, as the editor has it', () => {

	const items = layout();
	const on = pourWorks( items[ 4 ], items );
	assert.equal( on.support?.item.id, 'f1' );
	assert.equal( on.levels.bottom, 0 );
	// Moved off the pad alone (move_item, edit_item): its bars' dowels aren't cast into it, its bottom
	// the ground's.
	const bare = { ...items[ 4 ].params, against: [], dowelFace: '', dowelCount: 0, dowelInto: '' };
	assert.ok( pourWorks( { ...items[ 4 ], params: bare }, items ).rebar.bars.some( b => b.where.startsWith( 'dowels into the pad' ) ) );
	const moved = { ...items[ 4 ], east: 5, params: bare };
	const off = pourWorks( moved, items.map( item => item.id === 'c1' ? moved : item ) );
	assert.equal( off.support, null );
	assert.ok( off.flags.some( f => f.id === 'column-off-footing' ), off.flags.map( f => f.id ).join() );
	assert.ok( ! off.rebar.bars.some( b => b.where.startsWith( 'dowels into the pad' ) ), off.rebar.bars.map( b => b.where ).join( '; ' ) );
	// A wall drawn within a strip footing is on it; moved off its end, it isn't.
	const strip = { id: 's1', kind: 'footing', east: 0, north: 20, heading: 0, params: { label: 'F2', points: [ [ - 3, 0 ], [ 3, 0 ] ], width: 0.6, depth: 0.3, levelBy: 'level', bottom: - 0.3 } };
	const wall = { id: 'w1', kind: 'concrete-wall', east: 0, north: 20, heading: 0, params: { label: 'W1', points: [ [ - 2, 0 ], [ 2, 0 ] ], levelBy: 'footing', on: 's1' } };
	assert.equal( pourWorks( wall, [ strip, wall ] ).support?.item.id, 's1' );
	const along = { ...wall, east: 4 };
	assert.equal( pourWorks( along, [ strip, along ] ).support, null );
	assert.ok( pourWorks( along, [ strip, along ] ).flags.some( f => f.id === 'wall-off-footing' ) );

} );

test( 'takeoff: grouped by status, label and pour; trucks per pour; CSV', () => {

	const items = layout();
	const byPour = takeoff( items, { groupBy: 'pour' } );
	assert.deepEqual( byPour.rows.map( r => r.group ), [ 'demo', 'Pour 1', 'Pour 2' ] );
	const [ demo, one, two ] = byPour.rows.map( rowOut );
	assert.deepEqual( { m3: demo.demo_m3, t: demo.demo_t }, { m3: 0.5, t: 1.2 } );
	assert.equal( one.concrete_m3, 0.5 );
	assert.equal( one.trucks, 1 );
	assert.equal( two.items.join(), 'C1,AR1' );
	assert.equal( two.dowels, 4 );
	assert.equal( two.holes, 0 );
	assert.deepEqual( two.anchor_rods, { '3/4" × 490 mm': 4 } );
	// The plate's grout only (0.6 m square with its skirt, 30 mm): C1's own under it isn't counted.
	assert.equal( two.grout_m3, 0.011 );
	assert.equal( two.grout_bags, 1 );
	assert.equal( byPour.truckM3, TRUCK_M3 );
	// The total's trucks are each pour's, not the sum's.
	assert.equal( byPour.total.trucks, 2 );
	assert.equal( takeoff( items, { groupBy: 'status' } ).rows.length, 2 );
	assert.equal( takeoff( items, { groupBy: 'label' } ).rows.length, 4 );
	const csv = byPour.csv.split( '\n' );
	assert.equal( csv.length, 5 );
	assert.match( csv[ 0 ], /^pour,items,concrete m3,order m3,order yd3,waste %,trucks,form contact m2,rebar kg/ );
	assert.match( csv[ 4 ], /^total,/ );
	// A smaller truck: more of them.
	const big = [ { kind: 'slab', id: 's1', east: 0, north: 0, heading: 0, params: { label: 'S1', points: square( 10, 10 ), thickness: 0.2, support: 'on-grade', pour: 'Pour 3' } } ];
	assert.equal( tabulate( linesOf( big ), { groupBy: 'pour', truckM3: 8 } ).rows[ 0 ].trucks, 3 );
	assert.equal( tabulate( linesOf( big ), { groupBy: 'pour', truckM3: 4 } ).rows[ 0 ].trucks, 6 );

} );

test( 'takeoff: extruded pours (new: order, forms, bars, grout, its pour; demo and cut: what comes out), cut existing structures', () => {

	const items = [
		{ id: 'a', kind: 'extrude', east: 0, north: 0, heading: 0, params: { label: 'X1', points: square( 2 ), height: 1, barAt: 0.3, pour: 'Pour 1', grout: 0.02 } },
		{ id: 'b', kind: 'extrude', east: 5, north: 0, heading: 0, params: { label: 'X2', points: square( 2 ), height: 1, status: 'demo' } },
		{ id: 'c', kind: 'extrude', east: 9, north: 0, heading: 0, params: { label: 'X3', points: square( 2 ), height: 2, status: 'existing', levelBy: 'level', bottom: 0, cutAt: 0.5 } },
		{ id: 'd', kind: 'extrude', east: 13, north: 0, heading: 0, params: { label: 'X4', points: square( 2 ), height: 2, status: 'existing' } },
		{ id: 'e', kind: 'existing-structure', east: 20, north: 0, heading: 0, params: { label: 'E1', points: square( 2 ), height: 2, levelBy: 'level', bottom: 0, cutAt: 1 } },
	];
	const lines = linesOf( items );
	assert.deepEqual( lines.map( l => [ l.label, l.status, l.pour ] ), [ [ 'X1', 'new', 'Pour 1' ], [ 'X2', 'demo', 'demo' ], [ 'X3', 'demo', 'demo' ], [ 'E1', 'demo', 'demo' ] ] );
	const x1 = lines[ 0 ].line;
	assert.equal( x1.concrete, 4 );
	assert.ok( Math.abs( x1.order - 4.2 ) < 1e-9 );
	assert.equal( x1.forms, 8 );
	assert.ok( x1.rebarKg > 0 && Object.keys( x1.rebar ).length === 1 );
	assert.ok( Math.abs( x1.grout - 4 * 0.02 ) < 1e-9 );
	assert.deepEqual( [ lines[ 1 ].line.demo, lines[ 2 ].line.demo, lines[ 3 ].line.demo ], [ 4, 6, 4 ] );
	const table = takeoff( items, { groupBy: 'pour' } );
	const pour1 = rowOut( table.rows.find( r => r.group === 'Pour 1' ) );
	assert.deepEqual( { order: pour1.order_m3, trucks: pour1.trucks, forms: pour1.form_contact_m2 }, { order: 4.25, trucks: 1, forms: 8 } );
	assert.equal( rowOut( table.rows.find( r => r.group === 'demo' ) ).demo_m3, 14 );
	assert.match( table.csv, /X1/ );

} );

test( 'takeoff: an extrude cast against existing work loses that face\'s forms only as far up as it goes', () => {

	// E1 4 x 2 m, 0.5 m tall; X1 a 2 m square 1 m tall north of it, its first face (south) on E1.
	const wall = { id: 'e', kind: 'existing-structure', east: 0, north: 0, heading: 0, params: { label: 'E1', points: square( 4, 2 ), height: 0.5, levelBy: 'level', bottom: 0 } };
	const block = { id: 'x', kind: 'extrude', east: 0, north: 2, heading: 0, params: { label: 'X1', points: square( 2 ), height: 1, levelBy: 'level', bottom: 0, against: [ 1 ] } };
	const [ line ] = linesOf( [ wall, block ] );
	assert.ok( Math.abs( line.line.forms - ( 8 - 1 ) ) < 1e-6, `forms ${ line.line.forms }` );

} );

test( 'takeoff: an extrude\'s bars as drawn by size, and its dowels (holes, adhesive) set on existing work', () => {

	const rect = ( e0, n0, e1, n1 ) => [ [ e0, n0 ], [ e1, n0 ], [ e1, n1 ], [ e0, n1 ] ];
	const fdn = { id: 'fdn', kind: 'existing-structure', east: 0, north: 0, heading: 0, params: { label: 'EX-FDN', points: rect( - 1, - 2, 7, 2 ), levelBy: 'level', bottom: - 2, height: 1 } };
	const blk = { id: 'blk', kind: 'extrude', east: 0, north: 0, heading: 0, params: { label: 'ANCHOR-BLK', points: rect( 0, - 1.5, 6, 1.5 ), height: 2, levelBy: 'footing', on: 'fdn', pour: 'Pour A',
		bars: { cage: { size: '25M', spacing: 0.25, faceSize: '20M', faceSpacing: 0.3 } }, dowels: [ { into: 'fdn', face: 'bottom', size: '25M', spacing: 0.35 } ] } };
	const [ line ] = linesOf( [ fdn, blk ] ).map( l => l.line );
	assert.deepEqual( Object.keys( line.rebar ).sort(), [ '20M', '25M' ] );
	assert.ok( Math.abs( line.rebarKg - line.rebar[ '20M' ] - line.rebar[ '25M' ] ) < 1e-6 );
	assert.ok( line.dowels > 40 && line.holes === line.dowels, `${ line.dowels } dowels` );
	assert.ok( Object.values( line.cartridges ).every( mL => mL > 0 ) );
	const row = rowOut( takeoff( [ fdn, blk ], { groupBy: 'pour' } ).rows.find( r => r.group === 'Pour A' ) );
	assert.deepEqual( Object.keys( row.rebar_by_size_kg ).sort(), [ '20M', '25M' ] );
	// To 0.1 kg as every pour gives it, the total the sum of the sizes (not 338.5 kg of 15M 339 kg).
	const tenths = kg => Math.abs( kg * 10 - Math.round( kg * 10 ) ) < 1e-9;
	assert.ok( tenths( row.rebar_kg ) && Object.values( row.rebar_by_size_kg ).every( tenths ), JSON.stringify( row ) );
	assert.ok( Math.abs( row.rebar_kg - row.rebar_by_size_kg[ '20M' ] - row.rebar_by_size_kg[ '25M' ] ) < 1e-9 );
	const plain = rowOut( takeoff( [ { id: 'p', kind: 'extrude', east: 0, north: 0, heading: 0, params: { label: 'X9', points: square( 2.3 ), height: 0.7, barAt: 0.2, topBarAt: 0.2 } } ] ).rows[ 0 ] );
	assert.ok( tenths( plain.rebar_kg ) && Object.values( plain.rebar_by_size_kg ).every( tenths ), JSON.stringify( plain ) );
	assert.equal( row.holes, line.holes );

} );

test( 'takeoff: lines of some items worked out among all of them (context)', () => {

	const items = layout();
	const ours = items.filter( item => item.kind === 'column' || item.kind === 'embed' );
	const among = linesOf( ours, null, items );
	assert.deepEqual( among.map( l => l.label ), [ 'C1', 'AR1' ] );
	// The column stands on and is dowelled into what's in the context, as in the whole layout's.
	const whole = linesOf( items ).filter( l => ours.includes( l.item ) );
	assert.deepEqual( among.map( l => l.line ), whole.map( l => l.line ) );

} );

test( 'dowels: a count split over faces totals the count', () => {

	const face = n => ( { face: { n, a: [ 0, 0 ], b: [ 2, 0 ], dir: [ 1, 0 ], out: [ 0, - 1 ], length: 2 }, label: 'E1', rings: [ [ [ - 1, - 2 ], [ 3, - 2 ], [ 3, 0 ], [ - 1, 0 ] ] ], y0: 0, y1: 1 } );
	const params = { code: 'csa', fc: 25, dowelSize: '15M', dowelAt: 0.4, dowelCount: 5, dowelFace: [ 1, 2 ], dowelEmbed: 0, dowelProjection: 0, adhesive: 'epoxy' };
	const shape = { outline: [ [ [ 0, 0 ], [ 2, 0 ], [ 2, 2 ], [ 0, 2 ] ] ], height: 1 };
	const total = count => epoxyDowels( 'concrete-wall', { ...params, dowelCount: count }, shape, { faces: [ face( 1 ), face( 2 ) ] } ).groups.reduce( ( n, g ) => n + g.count, 0 );
	assert.deepEqual( [ total( 5 ), total( 1 ), total( 4 ) ], [ 5, 1, 4 ] );

} );

test( 'one sheet, one bag: a small pedestal\'s forms and grout say them singly', () => {

	const works = pourWorks( { id: 'c', kind: 'column', east: 0, north: 0, heading: 0, params: { label: 'C1', width: 0.25, height: 0.5, grout: 0.02 } }, [] );
	assert.match( works.plan.summary, /, 1 sheet(,|$)/ );
	assert.match( works.grout.flag.text, /: [\d.]+ m³, 1 × 25 kg bag \(about/ );

} );

test( 'embeds: a plate in a side face takes no grout, nor a levelling nut and washer under it', () => {

	const plate = { pattern: 'grid', rows: 2, cols: 2, plateWidth: 0.4, plateLength: 0.4, grout: 0.03 };
	const top = embedTakeoff( normaliseEmbed( plate ) );
	const face = embedTakeoff( normaliseEmbed( { ...plate, face: 2, below: 0.5 } ) );
	assert.ok( top.grout && top.grout.volume > 0 );
	assert.equal( face.grout, null );
	assert.deepEqual( [ face.nuts, face.washers ], [ top.nuts - 4, top.washers - 4 ] );

} );
