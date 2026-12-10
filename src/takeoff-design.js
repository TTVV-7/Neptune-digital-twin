// A project's takeoff from its saved items: one table, grouped by status (new, demo), by label (each
// pour) or by pour (its pour group, 'Pour 1'), of the concrete to order (m³ and yd³ with waste), form
// contact, rebar by size, demo (m³ and tonnes), dowels (count, holes drilled, adhesive cartridges),
// anchor rods and embeds, grout (m³, bags) and mixer trucks per group. Worked out with the design
// functions the editor's P panels use (pour-works.js, embed-design.js); the editor's Takeoff button
// passes its own designs (designOf) for the same rows. As JSON rows, and CSV.
//
// No scene, no DOM and no three.js.

import { DEMO_DENSITY, FOOTING, GROUTS, isExisting, pourShape } from './concrete-design.js';
import { orderOf } from './concrete-sizes.js';
import { EXISTING, existingDemo, existingLevels, normaliseExisting } from './existing-design.js';
import { EMBED, embedTakeoff, normaliseEmbed } from './embed-design.js';
import { facePlacement, sideFaces } from './embed-face.js';
import { EXTRUDE, normaliseExtrude } from './extrude-design.js';
import { extrudeWorks, isExtrudeItem, isPourItem, isWorkItem, levelsOf, pourParams, pourWorks, tiersOnSite, toFrame, topRings } from './pour-works.js';

// A mixer truck's load (m³): the library's 10 yd³ truck.
export const TRUCK_M3 = 7.65;
const YD3 = 0.764555;
export const GROUP_BY = [ 'status', 'label', 'pour' ];

const blank = group => ( { group, pours: [], concrete: 0, order: 0, waste: 0, forms: 0, rebar: {}, rebarKg: 0, demo: 0, demoT: 0, dowels: 0, holes: 0, cartridges: {}, rods: {}, embeds: 0, grout: 0, groutBags: 0, trucks: 0 } );

// One pour's or item's line: what goes in its row. design: pour-works.js's (or the editor's designOf).
export function pourLine( kind, params, design ) {

	const line = blank( null );
	if ( isExisting( params ) ) {

		if ( params.status === 'demo' ) Object.assign( line, { demo: design.shape.volume, demoT: design.shape.volume * DEMO_DENSITY } );
		return line;

	}

	line.concrete = design.shape.volume;
	line.order = design.order.total;
	line.forms = design.plan.contact;
	for ( const [ size, kg ] of Object.entries( design.rebar.mass ) ) line.rebar[ size ] = kg;
	line.rebarKg = design.rebar.total;
	dowelsInto( line, design.rebar.dowels );
	const grout = design.grout ??( params.grout > 0 && kind !== 'slab' ? { volume: pourShape( kind, params ).area * params.grout } : null );
	if ( grout ) line.grout += grout.volume;
	return line;

}

// An embed's line: its rods by size and length, its grout, and adhesive where it's drilled in.
export function embedLine( take ) {

	const line = blank( null );
	line.embeds = 1;
	for ( const rod of take.rods ) {

		const name = `${ rod.size } × ${ Math.round( rod.length * 1000 ) } mm`;
		line.rods[ name ] = ( line.rods[ name ] ?? 0 ) + rod.count;

	}

	// Bars at each rod (anchor reinforcement).
	if ( take.bars ) {

		line.rebar[ take.bars.size ] = ( line.rebar[ take.bars.size ] ?? 0 ) + take.bars.kg;
		line.rebarKg += take.bars.kg;

	}

	if ( take.grout ) line.grout += take.grout.volume;
	if ( take.adhesive ) {

		line.holes += take.rods.reduce( ( n, r ) => n + r.count, 0 );
		const name = `${ take.adhesive.cartridge } mL ${ take.adhesive.key }`;
		line.cartridges[ name ] = ( line.cartridges[ name ] ?? 0 ) + take.adhesive.total;

	}

	return line;

}

// An embed's concrete (what its rods are set in), in its own frame, from saved items.
export function embedConcrete( item, items ) {

	const params = normaliseEmbed( item.params );
	const pour = params.on ? items.find( other => other.id === params.on ) : null;
	if ( ! pour || ! ( pour.kind === EXISTING || isExtrudeItem( pour ) || isPourItem( pour ) ) ) return null;
	// Set in its top (cut existing work's, the cut): the tiers that make it.
	const levels = levelsOf( pour, items );
	const tiers = tiersOnSite( pour, items, levels );
	if ( ! tiers.length ) return null;
	const frame = toFrame( item );
	const existing = pour.kind === EXISTING || isWorkItem( pour ) || ( isPourItem( pour ) && isExisting( pourParams( pour ) ) );
	// The grout the pour has on its top (m), if any: a second layer to the plate's.
	const poured = existing ? 0 : Number( pour.params?.grout ) || 0;
	// The code it's detailed by, for the rods' sizes in words (inches by ACI).
	const code = pour.params?.code === 'aci' ? 'aci' : 'csa';
	const label = pour.params?.label || pour.name || 'it';
	// In a side face (embed-face.js): the face about the plate's middle, in the rods' frame.
	if ( params.face > 0 ) {

		const at = facePlacement( params, sideFaces( pour, items, levels ), levels.top );
		if ( ! at ) return { item: pour, label, rings: [], depth: NaN, existing, grout: 0, code, face: params.face, missing: true };
		return { item: pour, label, rings: at.rings, depth: at.depth, existing, grout: 0, code, face: params.face, placement: at };

	}

	return { item: pour, label, rings: topRings( tiers ).map( ring => ring.map( frame ) ), depth: levels.top - levels.bottom, existing, grout: poured, code };

}

// The takeoff of a layout's items: { rows: [ row ], total: row, truckM3, csv }. lines: [ { group
// keys, line } ] made by linesOf (or the editor's own).
export function takeoff( items, { groupBy = 'status', truckM3 = TRUCK_M3, designs = null } = {} ) {

	return tabulate( linesOf( items, designs ), { groupBy, truckM3 } );

}

// An extruded pour's line (pour-works.js extrudeWorks' design): new, its concrete to order, form
// contact, bars and grout; demo, or existing cut at a level, what comes out.
export function extrudeLine( design ) {

	const line = blank( null );
	if ( design.params.status !== 'new' ) {

		if ( design.demo ) Object.assign( line, { demo: design.demo.volume, demoT: design.demo.tonnes } );
		return line;

	}

	line.concrete = design.shape.volume;
	line.order = design.order.total;
	line.forms = design.forms.contact;
	for ( const [ size, kg ] of Object.entries( design.rebar.mass ) ) line.rebar[ size ] = kg;
	line.rebarKg = design.rebar.total;
	dowelsInto( line, design.rebar.dowels );
	if ( design.grout ) line.grout += design.grout.volume;
	return line;

}

// Dowel groups (dowel-design.js's) counted into a line: the dowels, the holes drilled, the adhesive.
function dowelsInto( line, groups ) {

	for ( const g of groups ?? [] ) {

		line.dowels += g.count;
		if ( g.cast ) continue;
		line.holes += g.count;
		const name = `${ g.adhesive.cartridge } mL ${ g.adhesive.key }`;
		line.cartridges[ name ] = ( line.cartridges[ name ] ?? 0 ) + g.adhesive.total;

	}

}

// Each item's line with what it's grouped by: [ { label, status, pour, line } ]. context: the items
// they're worked out among (what they stand on, are cast against, are set in), all of `items` unless
// given.
export function linesOf( items, designs = null, context = items ) {

	const out = [];
	for ( const item of items ) {

		if ( isPourItem( item ) ) {

			const params = pourParams( item );
			if ( params.status === 'existing' ) continue;
			const design = designs?.get( item ) ?? pourWorks( item, context );
			out.push( { item, label: params.label || item.name || item.kind, status: params.status, pour: params.status === 'demo' ? 'demo' : params.pour || '(no pour)', kind: item.kind === FOOTING && params.shape === 'pad' ? 'pad-footing' : item.kind, line: pourLine( item.kind, params, design ) } );

		} else if ( item.kind === EXISTING && item.params ) {

			// Demo, all of it; existing cut at a level, what's over the cut.
			const params = normaliseExisting( item.params );
			const demo = existingDemo( params, existingLevels( params, 0 ) );
			if ( ! demo ) continue;
			out.push( { item, label: params.label, status: 'demo', pour: 'demo', kind: EXISTING, line: { ...blank( null ), demo: demo.volume, demoT: demo.volume * DEMO_DENSITY } } );

		} else if ( isExtrudeItem( item ) ) {

			const design = designs?.get( item ) ?? extrudeWorks( item, context );
			const { params } = design;
			if ( params.status !== 'new' && ! design.demo ) continue;
			const status = params.status === 'new' ? 'new' : 'demo';
			out.push( { item, label: params.label || item.name || EXTRUDE, status, pour: status === 'demo' ? 'demo' : params.pour || '(no pour)', kind: EXTRUDE, line: extrudeLine( design ) } );

		} else if ( item.kind === EMBED && item.params ) {

			const params = normaliseEmbed( item.params );
			const concrete = embedConcrete( item, context );
			const into = concrete?.item && isPourItem( concrete.item ) ? pourParams( concrete.item ) : concrete?.item && isExtrudeItem( concrete.item ) ? normaliseExtrude( concrete.item.params ) : null;
			out.push( { item, label: params.label, status: 'new', pour: into?.pour || '(no pour)', into: concrete?.label ?? null, kind: EMBED, line: embedLine( embedTakeoff( params, concrete ) ) } );

		}

	}

	return out;

}

// Lines summed into rows by group, trucks per row from its concrete; the cartridges counted from
// each row's adhesive (whole cartridges), the order to the next step (orderOf).
export function tabulate( lines, { groupBy = 'status', truckM3 = TRUCK_M3 } = {} ) {

	const rows = new Map();
	const total = blank( 'total' );
	for ( const entry of lines ) {

		const key = groupBy === 'label' ? entry.label : groupBy === 'pour' ? entry.pour : entry.status;
		if ( ! rows.has( key ) ) rows.set( key, blank( key ) );
		for ( const row of [ rows.get( key ), total ] ) add( row, entry );

	}

	const done = row => {

		row.order = orderOf( Math.round( row.order * 1e6 ) / 1e6 );
		row.orderYd3 = row.order / YD3;
		row.waste = row.concrete > 0 ? Math.round( ( row.order / row.concrete - 1 ) * 1000 ) / 10 : 0;
		row.trucks = row.order > 0 ? Math.ceil( row.order / truckM3 - 1e-9 ) : 0;
		row.groutBags = row.grout > 0 ? Math.ceil( row.grout * 1.1 / GROUTS[ 'non-shrink' ].yield - 1e-9 ) : 0;
		row.cartridgeCount = Object.fromEntries( Object.entries( row.cartridges ).map( ( [ name, mL ] ) => [ name, Math.ceil( mL / Number( name.split( ' ' )[ 0 ] ) - 1e-9 ) ] ) );
		return row;

	};
	const list = [ ...rows.values() ].map( done );
	// The order rounded per pour group before it's totalled (a truck is ordered for each pour).
	done( total );
	if ( list.length ) {

		total.order = list.reduce( ( s, r ) => s + r.order, 0 );
		total.orderYd3 = total.order / YD3;
		total.trucks = list.reduce( ( s, r ) => s + r.trucks, 0 );
		total.waste = total.concrete > 0 ? Math.round( ( total.order / total.concrete - 1 ) * 1000 ) / 10 : 0;

	}

	return { groupBy, truckM3, rows: list, total, csv: csvOf( list, total, groupBy ) };

}

function add( row, { label, line } ) {

	row.pours.push( label );
	for ( const key of [ 'concrete', 'order', 'forms', 'rebarKg', 'demo', 'demoT', 'dowels', 'holes', 'embeds', 'grout' ] ) row[ key ] += line[ key ];
	for ( const [ size, kg ] of Object.entries( line.rebar ) ) row.rebar[ size ] = ( row.rebar[ size ] ?? 0 ) + kg;
	for ( const [ name, mL ] of Object.entries( line.cartridges ) ) row.cartridges[ name ] = ( row.cartridges[ name ] ?? 0 ) + mL;
	for ( const [ name, n ] of Object.entries( line.rods ) ) row.rods[ name ] = ( row.rods[ name ] ?? 0 ) + n;

}

// A row as JSON for the MCP reply: rounded, empty parts left out.
export function rowOut( row ) {

	const r2 = v => Math.round( v * 100 ) / 100;
	const out = { group: row.group, items: row.pours };
	if ( row.concrete > 0 ) Object.assign( out, { concrete_m3: r2( row.concrete ), order_m3: r2( row.order ), order_yd3: r2( row.orderYd3 ), waste_pct: row.waste, trucks: row.trucks } );
	if ( row.forms > 0 ) out.form_contact_m2 = r2( row.forms );
	// Rebar to 0.1 kg, as each pour gives it.
	const r1 = v => Math.round( v * 10 ) / 10;
	if ( row.rebarKg > 0 ) Object.assign( out, { rebar_kg: r1( row.rebarKg ), rebar_by_size_kg: Object.fromEntries( Object.entries( row.rebar ).map( ( [ s, kg ] ) => [ s, r1( kg ) ] ) ) } );
	if ( row.demo > 0 ) Object.assign( out, { demo_m3: r2( row.demo ), demo_t: r2( row.demoT ) } );
	// Holes drilled for dowels, and for post-installed anchor rods.
	if ( row.dowels > 0 || row.holes > 0 ) Object.assign( out, row.dowels > 0 ? { dowels: row.dowels } : {}, { holes: row.holes } );
	if ( Object.keys( row.cartridgeCount ).length ) out.cartridges = row.cartridgeCount;
	if ( row.embeds > 0 ) Object.assign( out, { embeds: row.embeds, anchor_rods: row.rods } );
	if ( row.grout > 0 ) Object.assign( out, { grout_m3: Math.round( row.grout * 1000 ) / 1000, grout_bags: row.groutBags } );
	return out;

}

// The table as CSV: a row a group, then the total.
export function csvOf( rows, total, groupBy = 'status' ) {

	const sizes = [ ...new Set( [ ...rows, total ].flatMap( r => Object.keys( r.rebar ) ) ) ];
	const cartridges = [ ...new Set( [ ...rows, total ].flatMap( r => Object.keys( r.cartridgeCount ?? {} ) ) ) ];
	const rods = [ ...new Set( [ ...rows, total ].flatMap( r => Object.keys( r.rods ) ) ) ];
	const head = [ groupBy, 'items', 'concrete m3', 'order m3', 'order yd3', 'waste %', 'trucks', 'form contact m2', 'rebar kg', ...sizes.map( s => `rebar ${ s } kg` ), 'demo m3', 'demo t', 'dowels', 'holes', ...cartridges.map( c => `cartridges ${ c }` ), 'embeds', ...rods.map( r => `anchor rods ${ r }` ), 'grout m3', 'grout bags' ];
	const cell = v => {

		const text = typeof v === 'number' ? String( Math.round( v * 1000 ) / 1000 ) : String( v ?? '' );
		return /[",\n]/.test( text ) ? `"${ text.replace( /"/g, '""' ) }"` : text;

	};
	const tenth = v => Math.round( v * 10 ) / 10;
	const line = r => [ r.group, r.pours.join( ' ' ), r.concrete, r.order, r.orderYd3 ?? 0, r.waste, r.trucks, r.forms, tenth( r.rebarKg ), ...sizes.map( s => tenth( r.rebar[ s ] ?? 0 ) ), r.demo, r.demoT, r.dowels, r.holes, ...cartridges.map( c => r.cartridgeCount?.[ c ] ?? 0 ), r.embeds, ...rods.map( n => r.rods[ n ] ?? 0 ), r.grout, r.groutBags ].map( cell ).join( ',' );
	return [ head.map( cell ).join( ',' ), ...rows.map( line ), line( total ) ].join( '\n' );

}
