// A placed pour's design from a saved layout's items (no terrain: the ground at the site point, 0),
// as the editor's concrete.js designOf works it out: what it stands on (a new footing, or existing
// work), the existing work its against faces lie on (within 25 mm on plan and sharing height with
// it, each face's covered spans), its forms off those faces (against-design.js), its bars and its
// dowels (cast in, or drilled and epoxied: dowel-design.js), the concrete to order and its grout.
// For the MCP server's replies and takeoffs (worker/drive/mcp.js) and takeoff-design.js.
//
// No scene, no DOM and no three.js.

import { COLUMN, FOOTING, GROUTS, SLAB, WALL, columnLength, concreteOrder, existingFlags, existingPlan, isExisting, normaliseColumn, normaliseFooting, normaliseSlab, normaliseWall, pourFlags, pourLevels, pourShape } from './concrete-design.js';
import { columnForms, footingForms, wallForms } from './formwork-design.js';
import { slabFalsework } from './falsework-design.js';
import { pourRebar } from './rebar-design.js';
import { againstFaces, applyAgainst, facesTouching, pourFaces } from './against-design.js';
import { epoxyDowels, withDowels } from './dowel-design.js';
import { EXISTING, existingLevels, normaliseExisting } from './existing-design.js';
import { EXTRUDE, demoOf, extrudeFaces, extrudeForms, extrudeLevels, extrudeOrder, extrudeRebar, extrudeShape, normaliseExtrude } from './extrude-design.js';
import { tiersOf } from './extrude-shape.js';
import { insidePolygon, polygonArea } from './polygon.js';

export const NORMALISE = { [ FOOTING ]: normaliseFooting, [ WALL ]: normaliseWall, [ SLAB ]: normaliseSlab, [ COLUMN ]: normaliseColumn };
export const isPourItem = item => Object.hasOwn( NORMALISE, item?.kind ) && !! item.params;
export const pourParams = item => NORMALISE[ item.kind ]( item.params );
// An extruded pour (extrude-design.js).
export const isExtrudeItem = item => item?.kind === EXTRUDE && !! item.params;
// Existing work: an existing structure, an existing extruded pour, or a pour with status existing
// (not demo: it comes out).
export function isWorkItem( item ) {

	if ( ! item?.params ) return false;
	if ( item.kind === EXISTING ) return normaliseExisting( item.params ).status === 'existing';
	if ( item.kind === EXTRUDE ) return normaliseExtrude( item.params ).status === 'existing';
	return isPourItem( item ) && pourParams( item ).status === 'existing';

}

export const labelOf = item => item?.params?.label || item?.name || 'it';

// An item's frame on the site: [ u, v ] to [ east, north ], and back.
export function toSite( item ) {

	const r = ( Number( item.heading ) || 0 ) * Math.PI / 180;
	const [ e0, n0 ] = [ Number( item.east ) || 0, Number( item.north ) || 0 ];
	return ( [ u, v ] ) => [ e0 + u * Math.cos( r ) + v * Math.sin( r ), n0 - u * Math.sin( r ) + v * Math.cos( r ) ];

}

export function toFrame( item ) {

	const r = ( Number( item.heading ) || 0 ) * Math.PI / 180;
	const [ e0, n0 ] = [ Number( item.east ) || 0, Number( item.north ) || 0 ];
	return ( [ e, n ] ) => {

		const [ de, dn ] = [ e - e0, n - n0 ];
		return [ de * Math.cos( r ) - dn * Math.sin( r ), de * Math.sin( r ) + dn * Math.cos( r ) ];

	};

}

// Its tiers as kept ([ { points, from, to } ] over its bottom): an existing structure's or an
// extruded pour's; null for anything else.
function solidTiersOf( item ) {

	if ( item?.kind === EXISTING && item.params ) return tiersOf( normaliseExisting( item.params ) );
	if ( item?.kind === EXTRUDE && item.params ) return tiersOf( normaliseExtrude( item.params ) );
	return null;

}

// An existing structure's or an extruded pour's (every tier's), or a pour's, outline rings on the
// site, or null for anything else.
export function ringsOnSite( item ) {

	const site = toSite( item );
	const tiers = solidTiersOf( item );
	if ( tiers ) return tiers.map( t => t.points.map( site ) );
	if ( isPourItem( item ) ) return pourShape( item.kind, pourParams( item ) ).outline.map( ring => ring.map( site ) );
	return null;

}

// Its levels as existing work stands: cut for partial demo, its top is the cut ({ ..., top: the
// cut, whole: its top uncut }).
export const standing = ( levels, status ) => status === 'existing' && levels.cut !== null && levels.cut !== undefined ? { ...levels, top: levels.cut, whole: levels.top } : levels;

// What a pour stands on (its on, levelBy 'footing'): { item, work (existing work, not a new footing) }
// or null.
export function supportOf( params, items, kind ) {

	if ( kind === SLAB || params.levelBy !== 'footing' || ! params.on ) return null;
	const item = items.find( other => other.id === params.on && ( other.kind === EXISTING || isExtrudeItem( other ) || isPourItem( other ) ) );
	return item ? { item, work: isWorkItem( item ) } : null;

}

// An item's levels with the ground at the site point (0): { bottom, top }. A pour standing on another
// takes its top. Existing work cut for partial demo stands to its cut (top; whole, its top uncut).
export function levelsOf( item, items, depth = 0 ) {

	if ( item.kind === EXISTING ) {

		const p = normaliseExisting( item.params );
		return standing( existingLevels( p, 0 ), p.status );

	}

	if ( item.kind === EXTRUDE ) {

		const p = normaliseExtrude( item.params );
		return standing( extrudeLevels( p, 0 ), p.status );

	}

	const params = pourParams( item );
	const support = depth < 4 ? supportOf( params, items, item.kind ) : null;
	return pourLevels( item.kind, params, 0, { footingTop: support ? levelsOf( support.item, items, depth + 1 ).top : null } );

}

// An item's levels where they're fixed (at a level, or standing on what is), else null: on the
// ground, whose level only the editor knows.
export function fixedLevels( item, items, depth = 0 ) {

	if ( item.kind === EXISTING || item.kind === EXTRUDE ) {

		const p = item.kind === EXISTING ? normaliseExisting( item.params ) : normaliseExtrude( item.params );
		return p.levelBy === 'level' && p.bottom !== null ? levelsOf( item, items ) : null;

	}

	if ( ! isPourItem( item ) ) return null;
	const params = pourParams( item );
	if ( item.kind === SLAB ) return params.levelBy === 'level' && params.soffit !== null && params.support !== 'on-grade' ? pourLevels( SLAB, params, 0 ) : null;
	if ( params.levelBy === 'level' && params.bottom !== null ) return pourLevels( item.kind, params, 0 );
	const support = depth < 4 ? supportOf( params, items, item.kind ) : null;
	const under = support ? fixedLevels( support.item, items, depth + 1 ) : null;
	return under ? pourLevels( item.kind, params, 0, { footingTop: under.top } ) : null;

}

// What's there of it, tier by tier, on the site: [ { rings, bottom, top } ] (levels with the ground
// at 0), cut where it's cut (the tiers over the cut left out, the one it's through cut down to it).
// A pour is one tier, its outline. levels: its own (levelsOf's).
export function tiersOnSite( item, items, levels = levelsOf( item, items ) ) {

	const tiers = solidTiersOf( item );
	if ( ! tiers ) return isPourItem( item ) ? [ { rings: ringsOnSite( item ), bottom: levels.bottom, top: levels.top } ] : [];
	const site = toSite( item );
	return workTiers( tiers, levels, ring => ring.map( site ) );

}

// Tiers as kept ([ { points, from, to } ]) as tiersOnSite gives them: levels, its own (its top the
// cut where it's cut); site( ring ), a ring of its frame on the site. The editor's too.
export function workTiers( tiers, levels, site ) {

	const out = [];
	for ( const t of tiers ) {

		const [ bottom, top ] = [ levels.bottom + t.from, Math.min( levels.bottom + t.to, levels.top ) ];
		if ( top - bottom > 1e-3 ) out.push( { rings: [ site( t.points ) ], bottom, top } );

	}

	return out;

}

// The rings of the tiers that make its top: what stands on it stands on, what's set in it is set in.
export function topRings( tiers ) {

	const high = Math.max( ...tiers.map( t => t.top ) );
	return tiers.filter( t => t.top >= high - 1e-3 ).flatMap( t => t.rings );

}

// A pour's (or an extruded pour's) faces on the site, its params as given (as it's to be saved);
// given its levels, each with its own: [ { n, a, b, ..., bottom, top } ].
export function facesOnSite( item, params, levels = null ) {

	const site = toSite( item );
	const faces = item.kind === EXTRUDE ? extrudeFaces( params ) : pourFaces( item.kind, params );
	return faces.map( face => ( { ...face, a: site( face.a ), b: site( face.b ), ...levels ? faceLevels( face, levels ) : {} } ) );

}

// A face's levels: an extruded pour's, its tier's; a pour's, the pour's.
export const faceLevels = ( face, levels ) => face.from !== undefined ? { bottom: levels.bottom + face.from, top: levels.bottom + face.to } : { bottom: levels.bottom, top: levels.top };

// Which faces (on the site, with levels: facesOnSite's) lie on another's tiers (tiersOnSite's):
// within 25 mm on plan and sharing at least 10 mm of height with a tier, tier by tier. { faces: [ n ],
// spans: { [ n ]: [ tier ] } } or null where none does. The editor's too.
export function touchingTiers( faces, tiers ) {

	const spans = {};
	for ( const tier of tiers ) {

		const near = faces.filter( f => Math.min( tier.top, f.top ) - Math.max( tier.bottom, f.bottom ) >= 0.01 );
		if ( near.length ) for ( const n of facesTouching( near, tier.rings ) ) ( spans[ n ] ??= [] ).push( tier );

	}

	const numbers = Object.keys( spans ).map( Number ).sort( ( a, b ) => a - b );
	return numbers.length ? { faces: numbers, spans } : null;

}

// The existing work a pour's faces lie on: within 25 mm on plan and sharing at least 10 mm of height
// with it (tier by tier), as the editor's touchingOf: [ { item, index, label, faces: [ n ], spans }
// ]. `only`: those items (existing work or not).
export function touchingOf( item, params, levels, items, only = null ) {

	const faces = facesOnSite( item, params, levels );
	const out = [];
	items.forEach( ( other, index ) => {

		if ( other === item || ( only ? ! only.includes( other ) : ! isWorkItem( other ) ) ) return;
		const hit = touchingTiers( faces, tiersOnSite( other, items ) );
		if ( hit ) out.push( { item: other, index, label: labelOf( other ), ...hit } );

	} );
	return out;

}

// Where on each face the existing work it lies on is, up from the pour's bottom, tier by tier:
// { [ n ]: [ [ y0, y1 ], ... ] }. The editor's too.
export function coveredOf( touching, levels ) {

	const covered = {};
	for ( const touch of touching ) for ( const n of touch.faces ) for ( const tier of touch.spans[ n ] ) ( covered[ n ] ??= [] ).push( [ tier.bottom - levels.bottom, tier.top - levels.bottom ] );
	return covered;

}

const FORMS = { [ FOOTING ]: footingForms, [ WALL ]: wallForms, [ COLUMN ]: columnForms };

// A pour's design: { kind, params, shape, levels, plan, rebar, dowels, order, grout, flags, support,
// touching }. item: as saved ({ kind, params, east, north, heading, id }); items: the layout's.
export function pourWorks( item, items ) {

	const kind = item.kind;
	const params = pourParams( item );
	const shape = pourShape( kind, params );
	const support = supportOf( params, items, kind );
	const levels = pourLevels( kind, params, 0, { footingTop: support ? levelsOf( support.item, items ).top : null } );
	if ( isExisting( params ) ) return { kind, params, shape, levels, plan: existingPlan( params ), rebar: null, dowels: null, order: null, grout: null, flags: existingFlags( params, shape ), support, touching: [] };
	const ground = levels.ground - levels.bottom;
	let plan;
	if ( kind === SLAB ) {

		const frame = toFrame( item );
		const columns = items.filter( other => other.kind === COLUMN && other.params ).map( other => ( { at: frame( [ Number( other.east ) || 0, Number( other.north ) || 0 ] ), c: normaliseColumn( other.params ) } ) )
			.filter( ( { at } ) => insidePolygon( params.points, ...at ) ).map( ( { at, c } ) => ( { at, half: [ c.width / 2, columnLength( c ) / 2 ] } ) );
		plan = slabFalsework( params, shape, levels, () => 0, { columns } );

	} else plan = FORMS[ kind ]( params, shape, levels, { ground } );
	// Off the faces cast against: those lying on existing work only as far up as it goes.
	const touching = againstFaces( kind, params ).length ? touchingOf( item, params, levels, items ) : [];
	const named = touching.map( t => t.label );
	plan = applyAgainst( plan, kind, params, { what: named.length ? named.join( ' and ' ) : 'existing work or the earth', covered: coveredOf( touching, levels ) } );
	if ( support ) {

		plan.members = plan.members.filter( m => m.type !== 'stake' );
		if ( plan.quantities.stakes ) plan.quantities.stakes = { count: 0 };

	}

	const footing = support && ! support.work ? { params: normaliseFooting( support.item.params ) } : null;
	const cast = pourRebar( kind, params, shape, levels, { on: footing } );
	const dowels = dowelsOf( item, params, shape, levels, items, support, touching, cast );
	const rebar = withDowels( cast, dowels, params, kind );
	const order = concreteOrder( kind, params, shape.volume );
	const grout = groutOf( kind, params, shape );
	const flags = [ ...pourFlags( kind, params, shape, levels ), ...plan.flags, ...rebar.flags, ...grout ? [ grout.flag ] : [] ];
	return { kind, params, shape, levels, plan, rebar, dowels, order, grout, flags, support, touching };

}

// Its dowels (dowel-design.js), in its own frame: drilled and epoxied into the existing work it
// stands on and its against faces lie on (or, given dowelInto, that item: its top where it stands on
// it, else the faces lying on it), or cast into a new footing given dowelInto (or standing on it).
function dowelsOf( item, params, shape, levels, items, support, touching, rebar ) {

	const frame = toFrame( item );
	const into = params.dowelInto ? items.find( other => other.id === params.dowelInto ) ?? null : null;
	const work = into ? ( isWorkItem( into ) ? into : null ) : support?.work ? support.item : null;
	let on = null, cast = null;
	const standsOnIt = target => support && support.item === target;
	if ( work && ( ! into || standsOnIt( work ) ) ) {

		const theirs = levelsOf( work, items );
		on = { label: labelOf( work ), rings: topRings( tiersOnSite( work, items, theirs ) ).map( ring => ring.map( frame ) ), depth: theirs.top - theirs.bottom };

	}

	// Into a new pour: cast in (only where given).
	const fresh = into && ! isWorkItem( into ) && isPourItem( into ) ? into : ! into && support && ! support.work ? support.item : null;
	if ( fresh && params.dowelFace === 'top' ) {

		const theirs = levelsOf( fresh, items );
		cast = { label: labelOf( fresh ), depth: theirs.top - theirs.bottom };

	}

	// The faces: those cast against lying on existing work, or (given dowelInto) those lying on it.
	let faces = [];
	if ( into && work && ! on ) faces = facesOn( item, params, levels, items, touchingOf( item, params, levels, items, [ work ] ) );
	else if ( ! into ) {

		const mine = againstFaces( item.kind, params ).map( f => f.n );
		faces = facesOn( item, params, levels, items, touching.map( t => ( { ...t, faces: t.faces.filter( n => mine.includes( n ) ) } ) ) );

	}

	return epoxyDowels( item.kind, params, shape, { on, faces, rebar, cast } );

}

function facesOn( item, params, levels, items, touching ) {

	const frame = toFrame( item );
	const faces = [];
	for ( const touch of touching ) {

		// Tier by tier: each tier's outline, from its bottom to its top (or the cut).
		for ( const face of pourFaces( item.kind, params ).filter( f => touch.faces.includes( f.n ) ) ) {

			for ( const tier of touch.spans[ face.n ] ) faces.push( { face, label: touch.label, rings: tier.rings.map( ring => ring.map( frame ) ), y0: tier.bottom - levels.bottom, y1: tier.top - levels.bottom } );

		}

	}

	return faces;

}

// An extruded pour's design (extrude-design.js) from saved items: { kind, params, shape, levels,
// forms, order, rebar, grout, demo, touching }. New: its forms off the faces cast against (those
// lying on existing work only as far up as it goes, tier by tier), its order, bars and grout; existing
// or demo: what comes out (demo all of it, existing cut at a level what's over the cut), or null.
export function extrudeWorks( item, items ) {

	const params = normaliseExtrude( item.params );
	const shape = extrudeShape( params );
	const levels = extrudeLevels( params, 0 );
	if ( params.status !== 'new' ) return { kind: EXTRUDE, params, shape, levels, forms: null, order: null, rebar: null, grout: null, demo: demoOf( params, shape, levels ), touching: [] };
	const named = params.against === 'all' || params.against.length > 0;
	const touching = named && params.forms !== 'earth' ? touchingOf( item, params, levels, items ) : [];
	const covered = coveredOf( touching, levels );
	const what = touching.length ? touching.map( t => t.label ).join( ' and ' ) : 'existing work or the earth';
	const forms = extrudeForms( params, levels, { ground: 0, covered: Object.keys( covered ).length ? covered : null, what } );
	const order = extrudeOrder( params, shape.volume );
	const rebar = extrudeRebar( params );
	// Grout over its top: the tiers whose tops are its top.
	const top = tiersOf( params ).filter( t => Math.abs( t.to - params.height ) < 1e-6 ).reduce( ( sum, t ) => sum + Math.abs( polygonArea( t.points ) ), 0 );
	const grout = params.grout > 0 ? groutVolume( top, params.grout ) : null;
	return { kind: EXTRUDE, params, shape, levels, forms, order, rebar, grout, demo: null, touching };

}

// Grout on a pour's top (params.grout m thick over its plan): { thickness, area, volume, bags, flag }.
export const GROUT_BAG = { kg: GROUTS[ 'non-shrink' ].bag, yield: GROUTS[ 'non-shrink' ].yield };
export function groutOf( kind, params, shape ) {

	if ( ! ( params.grout > 0 ) || kind === SLAB ) return null;
	return groutVolume( shape.area, params.grout );

}

export function groutVolume( area, thickness ) {

	const volume = area * thickness;
	const bags = Math.ceil( volume * 1.1 / GROUT_BAG.yield - 1e-9 );
	return { thickness, area, volume, bags, flag: { id: 'grout', level: 'note', text: `Non-shrink grout ${ Math.round( thickness * 1000 ) } mm on ${ area.toFixed( 2 ) } m²: ${ volume.toFixed( 3 ) } m³, ${ bags } × ${ GROUT_BAG.kg } kg bags (about ${ GROUT_BAG.yield } m³ a bag, 10 % over: verify the yield on the bag). Prepare the surface, saturate it, and place it from one side.`, source: 'tool default; the grout maker\'s data' } };

}
