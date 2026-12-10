// A placed pour's design from a saved layout's items (no terrain: the ground at the site point, 0),
// as the editor's concrete.js designOf works it out: what it stands on (a new footing, or existing
// work), the existing work its against faces lie on (within 25 mm on plan and sharing height with
// it, each face's covered spans), its forms off those faces (against-design.js), its bars and its
// dowels (cast in, or drilled and epoxied: dowel-design.js), the concrete to order and its grout.
// For the MCP server's replies and takeoffs (worker/drive/mcp.js) and takeoff-design.js.
//
// No scene, no DOM and no three.js.

import { COLUMN, FOOTING, GROUTS, SLAB, WALL, columnLength, concreteOrder, existingFlags, existingPlan, isExisting, normaliseColumn, normaliseFooting, normaliseSlab, normaliseWall, padUnder, pourFlags, pourLevels, pourShape, standsOn } from './concrete-design.js';
import { columnForms, footingForms, wallForms } from './formwork-design.js';
import { slabFalsework } from './falsework-design.js';
import { pourRebar } from './rebar-design.js';
import { EMBED, normaliseEmbed, onTop, plateGrouted } from './embed-design.js';
import { againstFaces, applyAgainst, facesTouching, pourFaces } from './against-design.js';
import { epoxyDowels, withDowels } from './dowel-design.js';
import { EXISTING, existingLevels, normaliseExisting } from './existing-design.js';
import { EXTRUDE, demoOf, extrudeFaces, extrudeForms, extrudeLevels, extrudeOrder, extrudeRebar, extrudeShape, inTenths, normaliseExtrude } from './extrude-design.js';
import { anticlockwise, tiersOf, tiersOverlap } from './extrude-shape.js';
import { barOf, sizeText } from './rebar-sizes.js';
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
// or null. Given the pour (`self`, placed), null too where it isn't over that any more, as the
// editor has it (concrete.js isOn): it stands on the ground under it then, flagged off it.
export function supportOf( params, items, kind, self = null, depth = 0 ) {

	if ( kind === SLAB || params.levelBy !== 'footing' || ! params.on ) return null;
	const item = items.find( other => other.id === params.on && ( other.kind === EXISTING || isExtrudeItem( other ) || isPourItem( other ) ) );
	if ( ! item || ( self && ! isOver( self, kind, params, item, items, depth ) ) ) return null;
	return { item, work: isWorkItem( item ) };

}

// Where a pour stands on what it's set on, as standsOn and padUnder take it (the editor's
// supportOnSite): a new footing's strip or pad (or existing work's strip footing), else existing
// work's top outline, as a pad's; null for what nothing stands on (a new wall, say).
function supportSite( support, items, depth ) {

	const site = toSite( support );
	if ( support.kind === FOOTING && isPourItem( support ) && ( ! isWorkItem( support ) || pourParams( support ).shape !== 'pad' ) ) {

		const p = pourParams( support );
		return p.shape === 'pad' ? { shape: 'pad', outline: pourShape( FOOTING, p ).outline[ 0 ].map( site ) } : { shape: 'strip', path: p.points.map( site ), width: p.width };

	}

	if ( ! isWorkItem( support ) ) return null;
	const tiers = tiersOnSite( support, items, levelsOf( support, items, depth + 1 ) );
	return tiers.length ? { shape: 'pad', outline: topRings( tiers )[ 0 ] } : null;

}

// Whether a pour (`self`) is over what it's set on: a wall's path within it, a column's middle over a
// pad or existing work, a footing's outline (a strip's path) on existing work.
function isOver( self, kind, params, support, items, depth ) {

	const site = supportSite( support, items, depth );
	if ( ! site ) return false;
	const mine = toSite( self );
	if ( kind === WALL ) return standsOn( params.points.map( mine ), site );
	if ( kind === COLUMN ) return site.shape === 'pad' && !! padUnder( [ Number( self.east ) || 0, Number( self.north ) || 0 ], [ site ] );
	if ( kind === FOOTING && isWorkItem( support ) ) return standsOn( ( params.shape === 'pad' ? pourShape( FOOTING, params ).outline[ 0 ] : params.points ).map( mine ), site );
	return false;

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
		return standing( extrudeLevels( p, 0, onTopOf( item, p, items, depth ) ), p.status );

	}

	const params = pourParams( item );
	const support = depth < 4 ? supportOf( params, items, item.kind, item, depth ) : null;
	return pourLevels( item.kind, params, 0, { footingTop: support ? levelsOf( support.item, items, depth + 1 ).top : null } );

}

// An item's levels where they're fixed (at a level, or standing on what is), else null: on the
// ground, whose level only the editor knows.
export function fixedLevels( item, items, depth = 0 ) {

	if ( item.kind === EXISTING || item.kind === EXTRUDE ) {

		const p = item.kind === EXISTING ? normaliseExisting( item.params ) : normaliseExtrude( item.params );
		// An extrude set on something (on): where that is.
		if ( item.kind === EXTRUDE && p.levelBy === 'footing' ) {

			const support = depth < 4 ? supportItem( item, p, items ) : null;
			return support && fixedLevels( support, items, depth + 1 ) ? levelsOf( item, items ) : null;

		}

		return p.levelBy === 'level' && p.bottom !== null ? levelsOf( item, items ) : null;

	}

	if ( ! isPourItem( item ) ) return null;
	const params = pourParams( item );
	if ( item.kind === SLAB ) return params.levelBy === 'level' && params.soffit !== null && params.support !== 'on-grade' ? pourLevels( SLAB, params, 0 ) : null;
	if ( params.levelBy === 'level' && params.bottom !== null ) return pourLevels( item.kind, params, 0 );
	const support = depth < 4 ? supportOf( params, items, item.kind, item, depth ) : null;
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
	const support = supportOf( params, items, kind, item );
	// Set on something it isn't over any more (or that's gone): on the ground, flagged (pourFlags).
	const off = kind !== SLAB && params.levelBy === 'footing' && ! support;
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
	// Anchor rods set in it (a pedestal): nothing's cast on it, its bars stop under its top.
	const capped = !! item.id && items.some( other => other.kind === EMBED && other.params?.on === item.id && onTop( other.params ) );
	const cast = pourRebar( kind, params, shape, levels, { on: footing, capped } );
	const dowels = dowelsOf( item, params, shape, levels, items, support, touching, cast );
	const rebar = withDowels( cast, dowels, params, kind );
	const order = concreteOrder( kind, params, shape.volume );
	// The grout under a base plate on it wins: its own on its top isn't drawn or counted then.
	const plates = platesOn( item, items );
	const grout = groutOf( kind, params, shape, plates );
	const flags = [ ...pourFlags( kind, params, shape, levels, { offFooting: off, footingStage: footing ? footing.params.stage : null } ), ...plan.flags, ...rebar.flags, ...grout ? [ grout.flag ] : [] ];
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
// forms, order, rebar, dowels, grout, demo, touching, support }. New: its forms off the faces cast
// against (those lying on existing work only as far up as it goes, tier by tier), its order, bars,
// dowels (extrudeDowels: drilled and epoxied into existing work, cast into new) and grout; existing
// or demo: what comes out (demo all of it, existing cut at a level what's over the cut), or null. Set
// on something (on), its bottom is that's top under it.
export function extrudeWorks( item, items ) {

	const params = normaliseExtrude( item.params );
	const shape = extrudeShape( params );
	const levels = extrudeLevels( params, 0, onTopOf( item, params, items ) );
	const support = params.levelBy === 'footing' ? supportItem( item, params, items ) : null;
	if ( params.status !== 'new' ) return { kind: EXTRUDE, params, shape, levels, forms: null, order: null, rebar: null, dowels: null, grout: null, demo: demoOf( params, shape, levels ), touching: [], support };
	const named = params.against === 'all' || params.against.length > 0;
	const touching = named && params.forms !== 'earth' ? touchingOf( item, params, levels, items ) : [];
	const covered = coveredOf( touching, levels );
	const what = touching.length ? touching.map( t => t.label ).join( ' and ' ) : 'existing work or the earth';
	const forms = extrudeForms( params, levels, { ground: 0, covered: Object.keys( covered ).length ? covered : null, what } );
	const order = extrudeOrder( params, shape.volume );
	const dowels = extrudeDowels( item, params, levels, items, support );
	const rebar = withExtrudeDowels( extrudeRebar( params ), dowels );
	// Grout over its top: the tiers whose tops are its top.
	const top = tiersOf( params ).filter( t => Math.abs( t.to - params.height ) < 1e-6 ).reduce( ( sum, t ) => sum + Math.abs( polygonArea( t.points ) ), 0 );
	const grout = params.grout > 0 && ! platesOn( item, items ).length ? groutVolume( top, params.grout, params.code ) : null;
	return { kind: EXTRUDE, params, shape, levels, forms, order, rebar, dowels, grout, demo: null, touching, support };

}

// What an extrude is set on (its on), or null.
export function supportItem( item, params, items ) {

	if ( params.levelBy !== 'footing' || ! params.on ) return null;
	return items.find( other => other !== item && other.id === params.on && ringsOnSite( other ) ) ?? null;

}

// The level an extrude set on something (levelBy footing, on) stands at: the top of that's tiers
// under its footprint (its bottom tiers' outlines), cut where it's cut; its top where none is under
// it; null where it's set on nothing there.
export function onTopOf( item, params, items, depth = 0 ) {

	if ( depth > 4 ) return null;
	const support = supportItem( item, params, items );
	if ( ! support ) return null;
	const site = toSite( item );
	const footprint = tiersOf( params ).filter( t => t.from < 1e-6 ).map( t => t.points.map( site ) );
	return topUnder( tiersOnSite( support, items, levelsOf( support, items, depth + 1 ) ), footprint );

}

// The highest top of the tiers ([ { rings, bottom, top } ], on the site) that overlap a footprint
// (rings on the site) on plan; of them all where none does. The editor's too.
export function topUnder( tiers, footprint ) {

	const ring = points => ( { points, from: 0, to: 1 } );
	const over = tiers.filter( t => t.rings.some( r => footprint.some( f => tiersOverlap( ring( r ), ring( f ) ) ) ) );
	const list = over.length ? over : tiers;
	return list.length ? Math.max( ...list.map( t => t.top ) ) : null;

}

// An extrude's dowels (its params.dowels), in its own frame, each as dowel-design.js works them out:
// face 'bottom', down into what it stands on (its on, or into) over the part of its footprint over
// it; a face number, along that face into what it lies on (into, or the existing work there) over
// the part of the face and the height they share; 'against', every face lying on into (or on
// existing work). Into existing work: drilled and epoxied (holes, edge distance and spacing against
// its outline, adhesive); into new concrete: cast in. { groups (each with spec, its dowel's index),
// bars, flags }.
export function extrudeDowels( item, params, levels, items, support = supportItem( item, params, items ) ) {

	const out = { groups: [], bars: [], flags: [] };
	if ( params.status !== 'new' || ! params.dowels?.length ) return out;
	const frame = toFrame( item );
	const tiers = tiersOf( params );
	const faces = extrudeFaces( params );
	const bottoms = tiers.filter( t => t.from < 1e-6 ).map( t => anticlockwise( t.points ) );
	const none = ( i, why ) => out.flags.push( { id: 'dowel-none', level: 'warn', text: `Dowels ${ i + 1 } (${ params.dowels[ i ].count || '' }${ params.dowels[ i ].count ? ' ' : '' }${ params.dowels[ i ].size }${ params.dowels[ i ].count ? '' : ` at ${ Math.round( params.dowels[ i ].spacing * 1000 ) } mm` }, ${ typeof params.dowels[ i ].face === 'number' ? `face ${ params.dowels[ i ].face }` : params.dowels[ i ].face }): ${ why }: none placed.`, source: 'tool default' } );
	params.dowels.forEach( ( d, i ) => {

		const into = d.into ? items.find( other => other !== item && other.id === d.into && ringsOnSite( other ) ) ?? null : null;
		if ( d.into && ! into ) return none( i, 'what they go into isn\'t there' );
		const p = { code: params.code, fc: params.fc, dowelSize: d.size, dowelCount: d.count, dowelAt: d.spacing, dowelEmbed: d.embed, dowelProjection: d.projection, adhesive: d.adhesive };
		let one;
		if ( d.face === 'bottom' ) {

			const target = into ?? support;
			if ( ! target ) return none( i, 'it stands on nothing (on), and into names nothing' );
			const theirs = levelsOf( target, items );
			const them = tiersOnSite( target, items, theirs );
			// The tiers whose tops it stands on (within 25 mm of its bottom), else its top's.
			let near = them.filter( t => Math.abs( t.top - levels.bottom ) <= 0.025 );
			if ( ! near.length ) near = them.filter( t => t.top >= theirs.top - 1e-3 );
			const rings = near.flatMap( t => t.rings ).map( ring => ring.map( frame ) );
			const shape = { outline: bottoms, height: params.height };
			p.dowelFace = 'top';
			one = isWorkItem( target )
				? epoxyDowels( EXTRUDE, p, shape, { on: { label: labelOf( target ), rings, depth: theirs.top - theirs.bottom, clip: true } } )
				: epoxyDowels( EXTRUDE, p, shape, { cast: { label: labelOf( target ), depth: theirs.top - theirs.bottom, rings } } );

		} else {

			// The faces asked for, over what's beside them (into, or existing work), sharing height with it:
			// a face over only part of it, that part.
			const list = [];
			const others = into ? [ into ] : items.filter( other => other !== item && isWorkItem( other ) );
			for ( const other of others ) {

				const fresh = ! isWorkItem( other );
				const theirs = tiersOnSite( other, items );
				for ( const face of faces ) {

					if ( typeof d.face === 'number' && face.n !== d.face ) continue;
					const [ fb, ft ] = [ levels.bottom + face.from, levels.bottom + face.to ];
					for ( const tier of theirs ) {

						if ( Math.min( tier.top, ft ) - Math.max( tier.bottom, fb ) < 0.01 ) continue;
						const rings = tier.rings.map( ring => ring.map( frame ) );
						const part = faceOver( face, rings );
						if ( part ) list.push( { face: part, label: labelOf( other ), rings, y0: Math.max( tier.bottom, fb ) - levels.bottom, y1: Math.min( tier.top, ft ) - levels.bottom, cast: fresh } );

					}

				}

			}

			if ( ! list.length ) return none( i, typeof d.face === 'number' ? `face ${ d.face } lies on ${ into ? labelOf( into ) : 'no existing work' } nowhere (within 25 mm, sharing height)` : `none of its faces lies on ${ into ? labelOf( into ) : 'existing work' }` );
			p.dowelFace = [ ...new Set( list.map( f => f.face.n ) ) ];
			const outline = [ ...new Set( list.map( f => f.face.tier ) ) ].map( k => anticlockwise( tiers[ k - 1 ].points ) );
			one = epoxyDowels( EXTRUDE, p, { outline, height: params.height }, { faces: list } );

		}

		if ( ! one.groups.length ) none( i, 'there\'s no room for them where it\'s over it' );
		for ( const g of one.groups ) out.groups.push( { ...g, spec: i } );
		out.bars.push( ...one.bars );
		out.flags.push( ...one.flags );

	} );
	return out;

}

// The part of a face (extrudeFaces') over rings beside it (just out from it, within 30 mm), as a face
// of its own, or null where it's under 50 mm.
function faceOver( face, rings ) {

	const off = 0.03;
	const at = t => [ face.a[ 0 ] + face.dir[ 0 ] * t + face.out[ 0 ] * off, face.a[ 1 ] + face.dir[ 1 ] * t + face.out[ 1 ] * off ];
	const [ p, q ] = [ at( 0 ), at( face.length ) ];
	const ts = [ 0, face.length ];
	for ( const ring of rings ) for ( let i = 0; i < ring.length; i ++ ) {

		const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
		const [ rx, ry, sx, sy ] = [ q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ], b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ];
		const denom = rx * sy - ry * sx;
		if ( Math.abs( denom ) < 1e-12 ) continue;
		const t = ( ( a[ 0 ] - p[ 0 ] ) * sy - ( a[ 1 ] - p[ 1 ] ) * sx ) / denom;
		const s = ( ( a[ 0 ] - p[ 0 ] ) * ry - ( a[ 1 ] - p[ 1 ] ) * rx ) / denom;
		if ( t > 0 && t < 1 && s >= 0 && s <= 1 ) ts.push( t * face.length );

	}

	ts.sort( ( x, y ) => x - y );
	const inside = pt => rings.reduce( ( odd, ring ) => insidePolygon( ring, pt[ 0 ], pt[ 1 ] ) ? ! odd : odd, false );
	let [ t0, t1 ] = [ Infinity, - Infinity ];
	for ( let k = 0; k + 1 < ts.length; k ++ ) {

		if ( ts[ k + 1 ] - ts[ k ] < 1e-6 || ! inside( at( ( ts[ k ] + ts[ k + 1 ] ) / 2 ) ) ) continue;
		[ t0, t1 ] = [ Math.min( t0, ts[ k ] ), Math.max( t1, ts[ k + 1 ] ) ];

	}

	if ( ! ( t1 - t0 >= 0.05 ) ) return null;
	if ( t0 < 1e-6 && t1 > face.length - 1e-6 ) return face;
	const a = [ face.a[ 0 ] + face.dir[ 0 ] * t0, face.a[ 1 ] + face.dir[ 1 ] * t0 ];
	return { ...face, a, b: [ face.a[ 0 ] + face.dir[ 0 ] * t1, face.a[ 1 ] + face.dir[ 1 ] * t1 ], length: t1 - t0 };

}

// An extrude's bars with its dowels added: a mark each (size, length to 5 mm and where), straight,
// the mass and count with them, their groups (rebar.dowels) and flags after its own.
export function withExtrudeDowels( rebar, dowels ) {

	if ( ! dowels.bars.length ) return { ...rebar, flags: [ ...rebar.flags, ...dowels.flags ], dowels: dowels.groups };
	const groups = new Map();
	for ( const bar of dowels.bars ) {

		const key = `${ bar.size }|${ Math.round( bar.length / 0.005 ) }|${ bar.where }`;
		if ( ! groups.has( key ) ) groups.set( key, { size: bar.size, length: Math.round( bar.length * 1000 ) / 1000, where: bar.where, runs: [] } );
		groups.get( key ).runs.push( bar.run.map( p => p.map( x => Math.round( x * 10000 ) / 10000 ) ) );

	}

	const bars = [ ...rebar.bars ];
	const mass = { ...rebar.mass };
	let [ total, count ] = [ rebar.total, rebar.count ?? 0 ];
	for ( const g of groups.values() ) {

		bars.push( { mark: `X${ bars.length + 1 }`, size: g.size, count: g.runs.length, length: g.length, layer: `dowels ${ g.where }`, runs: g.runs, shape: 'straight', epoxied: ! g.where.startsWith( 'cast' ) } );
		const kg = g.runs.length * g.length * barOf( g.size ).kg;
		mass[ g.size ] = ( mass[ g.size ] ?? 0 ) + kg;
		total += kg;
		count += g.runs.length;

	}

	return inTenths( { ...rebar, bars, mass, total, count, flags: [ ...rebar.flags, ...dowels.flags ], dowels: dowels.groups } );

}
// Grout on a pour's top (params.grout m thick over its plan): { thickness, area, volume, bags, flag }.
export const GROUT_BAG = { kg: GROUTS[ 'non-shrink' ].bag, yield: GROUTS[ 'non-shrink' ].yield };
// `plates`: the labels of anchor rods on it with grout under their base plates (platesOn): the
// plates' grout is the grout there, so this isn't drawn or counted, and its note says so.
export function groutOf( kind, params, shape, plates = [] ) {

	if ( ! ( params.grout > 0 ) || kind === SLAB ) return null;
	if ( plates.length ) return { thickness: 0, area: shape.area, volume: 0, bags: 0, under: plates, flag: { id: 'grout-under-plate', level: 'note', text: `Its own ${ sizeText( params.grout, params.code ) } of grout on its top isn't drawn or counted: the grout under ${ plates.join( ' and ' ) }'s base plate is the grout there. Set its grout to 0 to say so.`, source: 'tool default' } };
	return groutVolume( shape.area, params.grout, params.code );

}

// The labels of the anchor rods set in an item (by its id) with grout under their base plates.
export function platesOn( item, items ) {

	if ( ! item?.id ) return [];
	return items.filter( other => other.kind === EMBED && other.params?.on === item.id && plateGrouted( normaliseEmbed( other.params ) ) ).map( other => normaliseEmbed( other.params ).label || other.name || 'the anchor rods' );

}

export function groutVolume( area, thickness, code = 'csa' ) {

	const volume = area * thickness;
	const bags = Math.ceil( volume * 1.1 / GROUT_BAG.yield - 1e-9 );
	return { thickness, area, volume, bags, flag: { id: 'grout', level: 'note', text: `Non-shrink grout ${ sizeText( thickness, code ) } on ${ area.toFixed( 2 ) } m²: ${ volume.toFixed( 3 ) } m³, ${ bags } × ${ GROUT_BAG.kg } kg bag${ bags === 1 ? '' : 's' } (about ${ GROUT_BAG.yield } m³ a bag, 10 % over: verify the yield on the bag). Prepare the surface, saturate it, and place it from one side.`, source: 'tool default; the grout maker\'s data' } };

}
