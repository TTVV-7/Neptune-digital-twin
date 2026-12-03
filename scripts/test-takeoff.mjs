// Anchor rods (src/embed-design.js), a pour's dowels into an item and its grout (src/pour-works.js),
// and the takeoff (src/takeoff-design.js) the MCP's takeoff tool and the editor's Takeoff button give.
// node --test scripts/test-takeoff.mjs

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMBED, embedTakeoff, nextEmbedLabel, normaliseEmbed, rodSpots, saveEmbed } from '../src/embed-design.js';
import { ADHESIVE_WASTE, adhesiveFor } from '../src/dowel-design.js';
import { pourWorks } from '../src/pour-works.js';
import { TRUCK_M3, linesOf, rowOut, takeoff, tabulate } from '../src/takeoff-design.js';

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
	assert.ok( ! works.plan.flags.some( f => [ 'clamp-size', 'clamp-load', 'no-spacing' ].includes( f.id ) && /face [24]\b/.test( f.text ) ) );
	assert.ok( Math.abs( works.grout.volume - 0.025 ) < 1e-9 );
	assert.equal( works.grout.bags, 3 );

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
	assert.ok( two.grout_m3 > 0.025 && two.grout_bags >= 3 );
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
