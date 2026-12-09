// What a section (site-section.js) draws of a pour's bars and dowels and of anchor rods, as plain
// data: the bars and dowels from a pour's design (pour-works.js, or the editor's concrete.js
// designOf: its bars, the dowels dowel-design.js added among them, and its levels), the rods, plate
// and grout from anchor rods' params (embed-design.js) and the level of the concrete's top they stand out of. The editor
// (section-lines.js) and the MCP server's view_section (worker/drive/mcp-shapes.js) both use it.
//
// No scene, no DOM and no three.js.

import { extrudeWorks, isExtrudeItem, isPourItem, levelsOf, pourWorks, toSite } from './pour-works.js';
import { EMBED, normaliseEmbed, nutAllowance, onTop, plateOf, postInstalled, rodDiameter, rodSpots } from './embed-design.js';
import { embedConcrete } from './takeoff-design.js';
import { barOf } from './rebar-sizes.js';

// A pour's dowels on the site: [ { name, size, db, at, embed, projection, epoxied, into, bars } ]
// (site-section.js's dowels). item: as saved or the editor's config ({ east, north, heading }); name:
// its label; design: { levels: { bottom }, rebar } (its bars, with rebar.dowels the groups).
export function dowelSources( item, name, design ) {

	const groups = design?.rebar?.dowels ?? [];
	if ( ! groups.length ) return [];
	const site = toSite( item );
	const bottom = design.levels?.bottom ?? 0;
	// A bar's run in the pour's frame ([ x = u, y up from its bottom, z = - v ]) on the site.
	const onSite = ( [ x, y, z ] ) => [ ...site( [ x, - z ] ), bottom + y ];
	// The dowels' runs, in the order their groups made them, by size and length (a pour's marks,
	// withDowels'), and by where too for an extrude's (withExtrudeDowels' marks, "dowels <where>",
	// cast in or drilled): each group takes its count of them in turn, so two groups of one size and
	// length (two faces, or into two things) are each drawn and labelled as themselves.
	const len = m => Math.round( m / 0.005 );
	const pools = new Map();
	for ( const b of design.rebar.bars ?? [] ) {

		const where = typeof b.layer === 'string' && b.layer.startsWith( 'dowels ' ) ? b.layer.slice( 7 ) : b.epoxied ? '' : null;
		if ( where === null ) continue;
		const key = `${ b.size }|${ len( b.length ) }|${ where }`;
		if ( ! pools.has( key ) ) pools.set( key, [] );
		pools.get( key ).push( ...b.runs );

	}

	const out = [];
	for ( const g of groups ) {

		const where = g.cast ? `cast into ${ g.into }` : `drilled & epoxied into ${ g.into }, ${ g.where }`;
		const pool = pools.get( `${ g.size }|${ len( g.length ) }|${ where }` ) ?? pools.get( `${ g.size }|${ len( g.length ) }|` );
		const runs = pool?.splice( 0, g.count > 0 ? g.count : pool.length ) ?? [];
		if ( ! runs.length ) continue;
		const at = Number.isFinite( g.spacing ) && g.spacing > 0 && g.spacing < 20 ? Math.round( g.spacing / 0.005 ) * 0.005 : 0;
		out.push( {
			name,
			size: g.size,
			db: barOf( g.size )?.db ?? 0.016,
			at,
			embed: g.embed,
			projection: g.projection,
			epoxied: ! g.cast,
			into: g.into,
			bars: runs.map( run => [ onSite( run[ 0 ] ), onSite( run[ run.length - 1 ] ) ] ),
		} );

	}

	return out;

}

// A pour's own bars on the site (site-section.js's bars), its dowels left out (dowelSources draws
// them): [ { name, covers: { bottom, sides, top } (mm), groups: [ { size, db, runs: [ [ [ e, n, y ],
// ... ] ] } ] } ], a group a bar mark. item, name and design as dowelSources'.
export function barSources( item, name, design ) {

	const marks = ( design?.rebar?.bars ?? [] ).filter( b => ! b.epoxied && ! ( typeof b.layer === 'string' && b.layer.startsWith( 'dowels' ) ) && b.runs?.length );
	if ( ! marks.length ) return [];
	const site = toSite( item );
	const bottom = design.levels?.bottom ?? 0;
	const onSite = ( [ x, y, z ] ) => [ ...site( [ x, - z ] ), bottom + y ];
	return [ {
		name,
		covers: design.rebar.covers ?? null,
		groups: marks.map( b => ( { size: b.size, db: barOf( b.size )?.db ?? 0.016, runs: b.runs.map( run => run.map( onSite ) ) } ) ),
	} ];

}

// Anchor rods on the site (site-section.js's embeds). item: as saved or the editor's config ({ east,
// north, heading, params }); top: the level of the concrete's top they stand out of; existing: set
// in existing work (drilled and epoxied).
export function embedSource( item, top, existing = false ) {

	const p = normaliseEmbed( item.params );
	const site = toSite( item );
	const spots = rodSpots( p );
	const d = rodDiameter( p );
	const plate = plateOf( p );
	const [ w, l ] = plate ? [ plate.width / 2, plate.length / 2 ] : [ 0, 0 ];
	return {
		name: p.label || item.name || 'AR',
		size: p.size,
		d,
		centre: site( [ 0, 0 ] ),
		radius: Math.max( 0, ...spots.map( ( [ u, v ] ) => Math.hypot( u, v ) ) ),
		rods: spots.map( site ),
		top,
		embed: p.embed,
		projection: p.projection,
		nut: nutAllowance( d ),
		plate: plate ? { corners: [ [ - w, - l ], [ w, - l ], [ w, l ], [ - w, l ] ].map( site ), thickness: plate.thickness } : null,
		grout: plate ? p.grout : 0,
		// Drilled and bonded (post-installed, or into existing work): no embedded nut.
		existing: postInstalled( p, existing ),
	};

}

// From a saved layout's items (the server's, with the ground at the site point): every pour's dowels
// and bars and every set of anchor rods, { dowels, bars, embeds }.
export function savedSectionSources( items ) {

	const dowels = [];
	const bars = [];
	const embeds = [];
	for ( const item of items ) {

		if ( ( isPourItem( item ) || isExtrudeItem( item ) ) && Number.isFinite( item.east ) && Number.isFinite( item.north ) ) {

			try {

				const name = item.params?.label || item.name || 'it';
				const works = isExtrudeItem( item ) ? extrudeWorks( item, items ) : pourWorks( item, items );
				dowels.push( ...dowelSources( item, name, works ) );
				bars.push( ...barSources( item, name, works ) );

			} catch {

				// A pour that can't be worked out draws no dowels or bars.

			}

		// (Rods in a side face aren't drawn in sections yet: only those standing out of a top.)
		} else if ( item.kind === EMBED && item.params && onTop( item.params ) ) {

			const concrete = embedConcrete( item, items );
			const p = normaliseEmbed( item.params );
			const top = concrete ? levelsOf( concrete.item, items ).top : p.top ?? ( Number( item.up ) || 0 );
			embeds.push( embedSource( item, top, concrete?.existing === true ) );

		}

	}

	return { dowels, bars, embeds };

}
