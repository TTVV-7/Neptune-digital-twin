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
import { insidePolygon } from './polygon.js';

export const NORMALISE = { [ FOOTING ]: normaliseFooting, [ WALL ]: normaliseWall, [ SLAB ]: normaliseSlab, [ COLUMN ]: normaliseColumn };
export const isPourItem = item => Object.hasOwn( NORMALISE, item?.kind ) && !! item.params;
export const pourParams = item => NORMALISE[ item.kind ]( item.params );
// Existing work: an existing structure, or a pour with status existing (not demo: it comes out).
export const isWorkItem = item => item?.kind === EXISTING ? normaliseExisting( item.params ).status === 'existing' : isPourItem( item ) && pourParams( item ).status === 'existing';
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

// An existing structure's or a pour's outline rings on the site, or null for anything else.
export function ringsOnSite( item ) {

	const site = toSite( item );
	if ( item?.kind === EXISTING && item.params ) return [ normaliseExisting( item.params ).points.map( site ) ];
	if ( isPourItem( item ) ) return pourShape( item.kind, pourParams( item ) ).outline.map( ring => ring.map( site ) );
	return null;

}

// What a pour stands on (its on, levelBy 'footing'): { item, work (existing work, not a new footing) }
// or null.
export function supportOf( params, items, kind ) {

	if ( kind === SLAB || params.levelBy !== 'footing' || ! params.on ) return null;
	const item = items.find( other => other.id === params.on && ( other.kind === EXISTING || isPourItem( other ) ) );
	return item ? { item, work: isWorkItem( item ) } : null;

}

// An item's levels with the ground at the site point (0): { bottom, top }. A pour standing on another
// takes its top.
export function levelsOf( item, items, depth = 0 ) {

	if ( item.kind === EXISTING ) return existingLevels( normaliseExisting( item.params ), 0 );
	const params = pourParams( item );
	const support = depth < 4 ? supportOf( params, items, item.kind ) : null;
	return pourLevels( item.kind, params, 0, { footingTop: support ? levelsOf( support.item, items, depth + 1 ).top : null } );

}

// An item's levels where they're fixed (at a level, or standing on what is), else null: on the
// ground, whose level only the editor knows.
export function fixedLevels( item, items, depth = 0 ) {

	if ( item.kind === EXISTING ) {

		const p = normaliseExisting( item.params );
		return p.levelBy === 'level' && p.bottom !== null ? existingLevels( p, 0 ) : null;

	}

	if ( ! isPourItem( item ) ) return null;
	const params = pourParams( item );
	if ( item.kind === SLAB ) return params.levelBy === 'level' && params.soffit !== null && params.support !== 'on-grade' ? pourLevels( SLAB, params, 0 ) : null;
	if ( params.levelBy === 'level' && params.bottom !== null ) return pourLevels( item.kind, params, 0 );
	const support = depth < 4 ? supportOf( params, items, item.kind ) : null;
	const under = support ? fixedLevels( support.item, items, depth + 1 ) : null;
	return under ? pourLevels( item.kind, params, 0, { footingTop: under.top } ) : null;

}

// A pour's faces on the site, its params as given (as it's to be saved).
export function facesOnSite( item, params ) {

	const site = toSite( item );
	return pourFaces( item.kind, params ).map( face => ( { ...face, a: site( face.a ), b: site( face.b ) } ) );

}

// The existing work a pour's faces lie on: within 25 mm on plan and sharing at least 10 mm of height
// with it, as the editor's touchingOf: [ { item, index, label, faces: [ n ] } ]. `only`: those items.
export function touchingOf( item, params, levels, items, only = null ) {

	const faces = facesOnSite( item, params );
	const out = [];
	items.forEach( ( other, index ) => {

		if ( other === item || ! isWorkItem( other ) || ( only && ! only.includes( other ) ) ) return;
		const theirs = levelsOf( other, items );
		if ( Math.min( theirs.top, levels.top ) - Math.max( theirs.bottom, levels.bottom ) < 0.01 ) return;
		const touching = facesTouching( faces, ringsOnSite( other ) );
		if ( touching.length ) out.push( { item: other, index, label: labelOf( other ), faces: touching } );

	} );
	return out;

}

// Where on each face the existing work it lies on is, up from the pour's bottom: { [ n ]: [ [ y0,
// y1 ], ... ] }.
export function coveredOf( touching, levels, items ) {

	const covered = {};
	for ( const touch of touching ) {

		const theirs = levelsOf( touch.item, items );
		for ( const n of touch.faces ) ( covered[ n ] ??= [] ).push( [ theirs.bottom - levels.bottom, theirs.top - levels.bottom ] );

	}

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
	plan = applyAgainst( plan, kind, params, { what: named.length ? named.join( ' and ' ) : 'existing work or the earth', covered: coveredOf( touching, levels, items ) } );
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
		on = { label: labelOf( work ), rings: ringsOnSite( work ).map( ring => ring.map( frame ) ), depth: theirs.top - theirs.bottom };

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

		const theirs = levelsOf( touch.item, items );
		for ( const face of pourFaces( item.kind, params ).filter( f => touch.faces.includes( f.n ) ) ) faces.push( { face, label: touch.label, rings: ringsOnSite( touch.item ).map( ring => ring.map( frame ) ), y0: theirs.bottom - levels.bottom, y1: theirs.top - levels.bottom } );

	}

	return faces;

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
