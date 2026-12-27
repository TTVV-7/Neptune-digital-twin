// A project's concrete work as an IFC file (IFC4, ISO 10303-21 text) that engineers and BIM people
// open in their own software (Revit, Tekla, Navisworks, Solibri, BIMcollab Zoom, Blender's Bonsai):
// real elements, not a mesh. Each pour is its IFC class (IfcFooting, IfcWall, IfcSlab, IfcColumn;
// an extruded pour an IfcFooting, user-defined 'extruded pour'), each tier a solid extruded between
// its levels; existing structures IfcBuildingElementProxy; status NEW, EXISTING or DEMOLISH as
// Pset_*Common.Status (existing work cut for partial demo: what stays, and what's over the cut as a
// demolish element of its own). Every bar the editor places (rebar-design.js, extrude-design.js,
// dowel-design.js), its centreline as drawn, is an IfcReinforcingBar (a swept disk at its nominal
// diameter: MAIN, LIGATURE for ties, ANCHORING for dowels), each pour's bars an IfcElementAssembly
// (REINFORCEMENT_UNIT). Anchor rods (embed-design.js, on a pour's top or in a side face,
// embed-face.js) are IfcMechanicalFastener (ANCHORBOLT) with their plate (IfcPlate), the grout under
// it and the bars beside each rod, as one IfcElementAssembly. Concrete strength and exposure, the
// pour group, the stage, the phases, the checks, mass and volume go in property sets. Equipment
// (what's placed from the library, your own models, tower cranes, rows) is an
// IfcBuildingElementProxy each, its model's triangles (thinned, ifc-shapes.js) written once however
// many of it are placed.
//
// Coordinates: metres, x east and y north of the site point, z its level plus the datum (an EL,
// datum.js) where one is set, so levels read as the drawings give them. IfcSite carries the datum as
// its RefElevation and the site's lat and lon where it's on the map.
//
// No scene, no DOM and no three.js: the editor's Export IFC (ifc-export-button.js), the MCP server's
// export_ifc and the tests (scripts/test-ifc-export.mjs) all write the same file. Bars as drawn are
// straight between their bends (no bend radius), as the editor draws them. A planning model: the
// structure is the engineer of record's.

import { COLUMN, FOOTING, SLAB, WALL, isExisting } from './concrete-design.js';
import { EXISTING, existingLevels, normaliseExisting } from './existing-design.js';
import { EMBED, barSpots, normaliseEmbed, nutAllowance, onTop, plateGrouted, rodDiameter, rodSpots } from './embed-design.js';
import { facePlacement, sideFaces } from './embed-face.js';
import { EXTRUDE, normaliseExtrude } from './extrude-design.js';
import { tiersOf } from './extrude-shape.js';
import { extrudeWorks, isExtrudeItem, isPourItem, levelsOf, pourParams, pourWorks, tiersOnSite, toSite, workTiers } from './pour-works.js';
import { barOf } from './rebar-sizes.js';
import { facesOf } from './step-export.js';

export const IFC_SCHEMA = 'IFC4';

// The IFC class of each kind of pour, and its predefined type.
const CLASSES = {
	[ FOOTING ]: params => params.shape === 'pad' ? [ 'IFCFOOTING', '.PAD_FOOTING.', 'Pset_FootingCommon', 'Footing' ] : [ 'IFCFOOTING', '.STRIP_FOOTING.', 'Pset_FootingCommon', 'Footing' ],
	[ WALL ]: () => [ 'IFCWALL', '.STANDARD.', 'Pset_WallCommon', 'Wall' ],
	[ SLAB ]: () => [ 'IFCSLAB', '.FLOOR.', 'Pset_SlabCommon', 'Slab' ],
	[ COLUMN ]: () => [ 'IFCCOLUMN', '.COLUMN.', 'Pset_ColumnCommon', 'Column' ],
};

// Colours (r, g, b 0-1, transparency 0-1).
const STYLES = {
	concrete: [ 0.75, 0.75, 0.73, 0 ],
	existing: [ 0.6, 0.61, 0.62, 0 ],
	demo: [ 0.85, 0.25, 0.18, 0.5 ],
	rebar: [ 0.55, 0.27, 0.15, 0 ],
	rod: [ 0.72, 0.74, 0.76, 0 ],
	plate: [ 0.35, 0.37, 0.4, 0 ],
	grout: [ 0.86, 0.84, 0.78, 0 ],
	solid: [ 0.55, 0.65, 0.78, 0 ],
};

// --- the STEP text ---------------------------------------------------------------------------------

// A real as STEP writes one: always with its point (1. not 1), to a tenth of a millimetre or so.
export function real( v ) {

	const n = Math.round( Number( v ) * 1e6 ) / 1e6;
	if ( ! Number.isFinite( n ) ) return '0.';
	if ( Object.is( n, - 0 ) || n === 0 ) return '0.';
	const text = String( n );
	if ( /e/i.test( text ) ) {

		const [ m, e ] = text.toUpperCase().split( 'E' );
		return `${ m.includes( '.' ) ? m : `${ m }.` }E${ e }`;

	}

	return text.includes( '.' ) ? text : `${ text }.`;

}

// A string as STEP writes one: quoted, quotes and backslashes doubled, anything past ASCII as \X2\
// (UTF-16, four hex digits each) ... \X0\.
export function str( value ) {

	if ( value === null || value === undefined ) return '$';
	let out = '';
	let wide = '';
	const flush = () => {

		if ( wide ) out += `\\X2\\${ wide }\\X0\\`;
		wide = '';

	};
	for ( const ch of String( value ) ) {

		const code = ch.codePointAt( 0 );
		if ( code >= 32 && code < 127 ) {

			flush();
			out += ch === '\'' ? '\'\'' : ch === '\\' ? '\\\\' : ch;

		} else if ( code >= 127 ) {

			const units = code > 0xffff ? [ 0xd800 + ( ( code - 0x10000 ) >> 10 ), 0xdc00 + ( ( code - 0x10000 ) & 0x3ff ) ] : [ code ];
			for ( const u of units ) wide += u.toString( 16 ).toUpperCase().padStart( 4, '0' );

		}

	}

	flush();
	return `'${ out }'`;

}

const list = values => `(${ values.join( ',' ) })`;
const ref = id => `#${ id }`;
const refs = ids => list( ids.map( ref ) );

// IFC's 22 character GlobalId from 128 bits (four 32-bit words), as IfcOpenShell's guid.compress.
const B64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
export function compressGuid( words ) {

	const bytes = [];
	for ( const w of words ) bytes.push( ( w >>> 24 ) & 255, ( w >>> 16 ) & 255, ( w >>> 8 ) & 255, w & 255 );
	// 2 chars from the first byte, then 4 from each 3 bytes.
	let out = B64[ bytes[ 0 ] >> 6 ] + B64[ bytes[ 0 ] & 63 ];
	for ( let i = 1; i < 16; i += 3 ) {

		const n = ( bytes[ i ] << 16 ) | ( bytes[ i + 1 ] << 8 ) | bytes[ i + 2 ];
		out += B64[ ( n >> 18 ) & 63 ] + B64[ ( n >> 12 ) & 63 ] + B64[ ( n >> 6 ) & 63 ] + B64[ n & 63 ];

	}

	return out;

}

// A GlobalId from a key (cyrb128): the same item exports with the same ids every time, so a model
// exported again updates in the engineer's software rather than duplicating.
export function guidOf( key ) {

	let [ h1, h2, h3, h4 ] = [ 1779033703, 3144134277, 1013904242, 2773480762 ];
	const text = String( key );
	for ( let i = 0; i < text.length; i ++ ) {

		const k = text.charCodeAt( i );
		h1 = h2 ^ Math.imul( h1 ^ k, 597399067 );
		h2 = h3 ^ Math.imul( h2 ^ k, 2869860233 );
		h3 = h4 ^ Math.imul( h3 ^ k, 951274213 );
		h4 = h1 ^ Math.imul( h4 ^ k, 2716044179 );

	}

	h1 = Math.imul( h3 ^ ( h1 >>> 18 ), 597399067 );
	h2 = Math.imul( h4 ^ ( h2 >>> 22 ), 2869860233 );
	h3 = Math.imul( h1 ^ ( h3 >>> 17 ), 951274213 );
	h4 = Math.imul( h2 ^ ( h4 >>> 19 ), 2716044179 );
	h1 ^= h2 ^ h3 ^ h4;
	h2 ^= h1;
	h3 ^= h1;
	h4 ^= h1;
	return compressGuid( [ h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0 ] );

}

// Entities written in turn, each given the next #id.
function writer() {

	const lines = [];
	const cache = new Map();
	return {
		lines,
		add( text ) {

			lines.push( text );
			return lines.length;

		},
		// The same entity once (points, directions, styles).
		once( text ) {

			if ( ! cache.has( text ) ) cache.set( text, this.add( text ) );
			return cache.get( text );

		},
	};

}

// --- geometry --------------------------------------------------------------------------------------

function signedArea( ring ) {

	let sum = 0;
	for ( let i = 0; i < ring.length; i ++ ) {

		const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
		sum += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ];

	}

	return sum / 2;

}

// A ring without its repeated closing point or points on top of each other.
function cleanRing( ring ) {

	const out = [];
	for ( const p of ring ) if ( ! out.length || Math.hypot( p[ 0 ] - out.at( - 1 )[ 0 ], p[ 1 ] - out.at( - 1 )[ 1 ] ) > 1e-5 ) out.push( p );
	while ( out.length > 1 && Math.hypot( out[ 0 ][ 0 ] - out.at( - 1 )[ 0 ], out[ 0 ][ 1 ] - out.at( - 1 )[ 1 ] ) < 1e-5 ) out.pop();
	return out;

}

// A polyline's points without repeats (a swept disk along a zero-length segment fails).
function cleanRun( run ) {

	const out = [];
	for ( const p of run ) if ( ! out.length || Math.hypot( p[ 0 ] - out.at( - 1 )[ 0 ], p[ 1 ] - out.at( - 1 )[ 1 ], p[ 2 ] - out.at( - 1 )[ 2 ] ) > 1e-5 ) out.push( p );
	return out;

}

const runLength = run => run.slice( 1 ).reduce( ( sum, p, i ) => sum + Math.hypot( p[ 0 ] - run[ i ][ 0 ], p[ 1 ] - run[ i ][ 1 ], p[ 2 ] - run[ i ][ 2 ] ), 0 );

// A frame's point (x, y, z in the frame) on the site: [ east, north, up ].
const inFrame = ( frame, [ x, y, z ] ) => [ 0, 1, 2 ].map( k => frame.o[ k ] + x * frame.x[ k ] + y * frame.y[ k ] + z * frame.z[ k ] );

// A pour's (or extruded pour's) frame as its bars are drawn: x = u, y up from its bottom, z = -v.
function pourFrame( item, bottom ) {

	const r = ( Number( item.heading ) || 0 ) * Math.PI / 180;
	return { o: [ Number( item.east ) || 0, Number( item.north ) || 0, bottom ], x: [ Math.cos( r ), - Math.sin( r ), 0 ], y: [ 0, 0, 1 ], z: [ - Math.sin( r ), - Math.cos( r ), 0 ] };

}

// --- the file --------------------------------------------------------------------------------------

// The IFC file of a layout's items: { text, counts, skipped }. name: the project's; datum: the site
// point's EL (or null); site: { lat, lon } where it's on the map; designs: the editor's own pour
// designs by item (designOf, as takeoff takes them), else worked out here; author: a name for the
// header; time: when (a Date); bodies: solids' meshes by item ({ mesh } as solids.js bodyOf makes
// them, metres east, north and up), each written as a faceted B-rep; shapes: equipment's by item
// ({ shape: { sets, size }, frame, copies, category, objectType } from ifc-shapes.js), without which
// it's left out (and counted as skipped).
export function ifcOf( items, { name = 'World Drive Build project', datum = null, site = null, designs = null, bodies = null, shapes = null, author = '', time = new Date(), phases = [] } = {} ) {

	const w = writer();
	const el = Number.isFinite( datum ) ? datum : 0;
	const counts = { elements: 0, equipment: 0, solids: 0, bars: 0, rods: 0, plates: 0, grout: 0, assemblies: 0, rebarKg: 0, concreteM3: 0 };
	const skipped = {};
	const point3 = p => w.once( `IFCCARTESIANPOINT(${ list( p.map( real ) ) })` );
	const point2 = p => w.once( `IFCCARTESIANPOINT(${ list( p.map( real ) ) })` );
	const dir = v => w.once( `IFCDIRECTION(${ list( v.map( real ) ) })` );
	const origin = point3( [ 0, 0, 0 ] );
	const zAxis = dir( [ 0, 0, 1 ] );
	const xAxis = dir( [ 1, 0, 0 ] );
	const world = w.add( `IFCAXIS2PLACEMENT3D(${ ref( origin ) },$,$)` );
	const north = dir( [ 0, 1 ] );
	const context = w.add( `IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,${ ref( world ) },${ ref( north ) })` );
	const body = w.add( `IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${ ref( context ) },$,.MODEL_VIEW.,$)` );
	const units = [
		w.add( 'IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)' ),
		w.add( 'IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)' ),
		w.add( 'IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)' ),
		w.add( 'IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)' ),
		w.add( 'IFCSIUNIT(*,.MASSUNIT.,.KILO.,.GRAM.)' ),
	];
	const unitAssignment = w.add( `IFCUNITASSIGNMENT(${ refs( units ) })` );
	const key = String( name );
	const project = w.add( `IFCPROJECT(${ str( guidOf( `${ key }|project` ) ) },$,${ str( name ) },${ str( 'Exported from World Drive Build' ) },$,$,$,(${ ref( context ) }),${ ref( unitAssignment ) })` );

	// The site: its datum as its RefElevation, its lat and lon on the map.
	const angle = deg => {

		const sign = deg < 0 ? - 1 : 1;
		let rest = Math.abs( deg );
		const d = Math.floor( rest );
		rest = ( rest - d ) * 60;
		const m = Math.floor( rest );
		rest = ( rest - m ) * 60;
		const s = Math.floor( rest );
		const micro = Math.round( ( rest - s ) * 1e6 );
		return list( [ d, m, s, micro ].map( v => String( sign * v ) ) );

	};
	const onMap = site && Number.isFinite( site.lat ) && Number.isFinite( site.lon );
	const sitePlacement = w.add( `IFCLOCALPLACEMENT($,${ ref( world ) })` );
	const siteId = w.add( `IFCSITE(${ str( guidOf( `${ key }|site` ) ) },$,'Site',${ str( Number.isFinite( datum ) ? `Site point = EL ${ datum.toFixed( 3 ) }` : 'Levels above the site point' ) },$,${ ref( sitePlacement ) },$,$,.ELEMENT.,${ onMap ? angle( site.lat ) : '$' },${ onMap ? angle( site.lon ) : '$' },${ Number.isFinite( datum ) ? real( datum ) : '$' },$,$)` );
	const buildingPlacement = w.add( `IFCLOCALPLACEMENT(${ ref( sitePlacement ) },${ ref( world ) })` );
	const building = w.add( `IFCBUILDING(${ str( guidOf( `${ key }|building` ) ) },$,${ str( name ) },$,$,${ ref( buildingPlacement ) },$,$,.ELEMENT.,$,$,$)` );
	const storeyPlacement = w.add( `IFCLOCALPLACEMENT(${ ref( buildingPlacement ) },${ ref( world ) })` );
	const storey = w.add( `IFCBUILDINGSTOREY(${ str( guidOf( `${ key }|storey` ) ) },$,'Site work',${ str( 'Coordinates: x east, y north of the site point, z its EL' ) },$,${ ref( storeyPlacement ) },$,$,.ELEMENT.,0.)` );
	w.add( `IFCRELAGGREGATES(${ str( guidOf( `${ key }|agg-project` ) ) },$,$,$,${ ref( project ) },(${ ref( siteId ) }))` );
	w.add( `IFCRELAGGREGATES(${ str( guidOf( `${ key }|agg-site` ) ) },$,$,$,${ ref( siteId ) },(${ ref( building ) }))` );
	w.add( `IFCRELAGGREGATES(${ str( guidOf( `${ key }|agg-building` ) ) },$,$,$,${ ref( building ) },(${ ref( storey ) }))` );

	// Styles, made once each.
	const styleIds = {};
	const styleOf = ( which, colours = STYLES[ which ] ) => {

		if ( styleIds[ which ] ) return styleIds[ which ];
		const [ r, g, b, t ] = colours;
		const colour = w.add( `IFCCOLOURRGB($,${ real( r ) },${ real( g ) },${ real( b ) })` );
		const shading = w.add( `IFCSURFACESTYLESHADING(${ ref( colour ) },${ real( t ) })` );
		styleIds[ which ] = w.add( `IFCSURFACESTYLE(${ str( which ) },.BOTH.,(${ ref( shading ) }))` );
		return styleIds[ which ];

	};

	// Materials, by name, and what's made of each (associated at the end).
	const materials = new Map();
	const madeOf = ( material, category, element ) => {

		if ( ! materials.has( material ) ) materials.set( material, { id: w.add( `IFCMATERIAL(${ str( material ) },$,${ str( category ) })` ), elements: [] } );
		materials.get( material ).elements.push( element );

	};

	const contained = [];
	const zOf = level => level + el;

	// A placement at the site point (each element's own), its geometry in site coordinates.
	const placement = () => w.add( `IFCLOCALPLACEMENT(${ ref( storeyPlacement ) },${ ref( world ) })` );

	// Solids into a body shape, styled.
	const shape = ( solids, type, style ) => {

		for ( const s of solids ) w.add( `IFCSTYLEDITEM(${ ref( s ) },(${ ref( styleOf( style ) ) }),$)` );
		const rep = w.add( `IFCSHAPEREPRESENTATION(${ ref( body ) },'Body',${ str( type ) },${ refs( solids ) })` );
		return w.add( `IFCPRODUCTDEFINITIONSHAPE($,$,(${ ref( rep ) }))` );

	};

	// A tier: its rings on the site extruded from bottom to top (levels), the largest ring its
	// outline, any others holes in it.
	const tierSolid = ( rings, bottom, top ) => {

		const clean = rings.map( cleanRing ).filter( r => r.length >= 3 && Math.abs( signedArea( r ) ) > 1e-8 ).sort( ( a, b ) => Math.abs( signedArea( b ) ) - Math.abs( signedArea( a ) ) );
		if ( ! clean.length || top - bottom < 1e-4 ) return null;
		const curve = ring => w.add( `IFCPOLYLINE(${ refs( [ ...ring, ring[ 0 ] ].map( point2 ) ) })` );
		const [ outer, ...holes ] = clean;
		const profile = holes.length ? w.add( `IFCARBITRARYPROFILEDEFWITHVOIDS(.AREA.,$,${ ref( curve( outer ) ) },${ refs( holes.map( curve ) ) })` ) : w.add( `IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${ ref( curve( outer ) ) })` );
		const at = w.add( `IFCAXIS2PLACEMENT3D(${ ref( point3( [ 0, 0, zOf( bottom ) ] ) ) },$,$)` );
		return w.add( `IFCEXTRUDEDAREASOLID(${ ref( profile ) },${ ref( at ) },${ ref( zAxis ) },${ real( top - bottom ) })` );

	};

	// A box in a frame: width along its x, length along its -z (as the editor's v), from y0 to y1.
	const boxSolid = ( frame, [ cx, cz ], width, length, y0, y1 ) => {

		const profile = w.add( `IFCRECTANGLEPROFILEDEF(.AREA.,$,$,${ real( width ) },${ real( length ) })` );
		const at = w.add( `IFCAXIS2PLACEMENT3D(${ ref( point3( inFrame( frame, [ cx, y0, cz ] ).map( ( v, k ) => k === 2 ? zOf( v ) : v ) ) ) },${ ref( dir( frame.y ) ) },${ ref( dir( frame.x ) ) })` );
		return w.add( `IFCEXTRUDEDAREASOLID(${ ref( profile ) },${ ref( at ) },${ ref( zAxis ) },${ real( y1 - y0 ) })` );

	};

	// A swept disk along a run of site points ([ east, north, level ]).
	const diskSolid = ( run, radius ) => {

		const line = w.add( `IFCPOLYLINE(${ refs( run.map( p => point3( [ p[ 0 ], p[ 1 ], zOf( p[ 2 ] ) ] ) ) ) })` );
		return w.add( `IFCSWEPTDISKSOLID(${ ref( line ) },${ real( radius ) },$,$,$)` );

	};

	// A property set on an object: { name: value } (numbers as reals, text as labels, true/false).
	const psets = [];
	const pset = ( object, setName, props, tag = setName ) => {

		const values = [];
		for ( const [ prop, v ] of Object.entries( props ) ) {

			if ( v === null || v === undefined || v === '' || ( typeof v === 'number' && ! Number.isFinite( v ) ) ) continue;
			const value = typeof v === 'boolean' ? `IFCBOOLEAN(${ v ? '.T.' : '.F.' })` : typeof v === 'number' ? ( prop.endsWith( 'Volume' ) || prop === 'NetVolume' ? `IFCVOLUMEMEASURE(${ real( v ) })` : prop.endsWith( 'Mass' ) ? `IFCMASSMEASURE(${ real( v ) })` : prop.endsWith( 'Length' ) || prop === 'ConcreteCover' || prop.startsWith( 'Overall' ) ? `IFCPOSITIVELENGTHMEASURE(${ real( v ) })` : prop === 'ReinforcementVolumeRatio' ? `IFCMASSDENSITYMEASURE(${ real( v ) })` : `IFCREAL(${ real( v ) })` ) : String( v ).length > 255 ? `IFCTEXT(${ str( v ) })` : `IFCLABEL(${ str( v ) })`;
			values.push( w.add( `IFCPROPERTYSINGLEVALUE(${ str( prop ) },$,${ value },$)` ) );

		}

		if ( ! values.length ) return;
		const set = w.add( `IFCPROPERTYSET(${ str( guidOf( `${ key }|${ tag }|${ object.key }` ) ) },$,${ str( setName ) },$,${ refs( values ) })` );
		psets.push( { set, object: object.id, key: `${ tag }|${ object.key }` } );

	};

	const quantities = ( object, setName, { volume, area, mass, length } ) => {

		const q = [];
		if ( volume > 0 ) q.push( w.add( `IFCQUANTITYVOLUME('NetVolume',$,$,${ real( volume ) },$)` ) );
		if ( area > 0 ) q.push( w.add( `IFCQUANTITYAREA('NetArea',$,$,${ real( area ) },$)` ) );
		if ( length > 0 ) q.push( w.add( `IFCQUANTITYLENGTH('Length',$,$,${ real( length ) },$)` ) );
		if ( mass > 0 ) q.push( w.add( `IFCQUANTITYWEIGHT('NetWeight',$,$,${ real( mass ) },$)` ) );
		if ( ! q.length ) return;
		const set = w.add( `IFCELEMENTQUANTITY(${ str( guidOf( `${ key }|${ setName }|${ object.key }` ) ) },$,${ str( setName ) },$,$,${ refs( q ) })` );
		psets.push( { set, object: object.id, key: `${ setName }|${ object.key }` } );

	};

	const aggregates = [];
	const phaseWords = item => {

		const p = item.phases;
		if ( ! p ) return { from: '', to: '' };
		// phases: the project's, [ { id, name } ] as kept (phases.js) or their names; an item's by
		// id, number (1 the first) or name.
		const named = p => typeof p === 'string' ? p : p?.name ?? '';
		const nameOf = v => typeof v === 'number' ? named( phases[ v - 1 ] ) || String( v ) : named( phases.find( p => p?.id === v ) ) || v || '';
		return { from: nameOf( p.from ), to: nameOf( p.to ) };

	};

	const itemKey = ( item, k ) => item.id || `${ item.kind }|${ item.params?.label || item.name || '' }|${ real( item.east ?? 0 ) }|${ real( item.north ?? 0 ) }|${ k }`;

	// --- the bars of a pour, as an assembly ----------------------------------------------------------

	const barType = b => {

		const words = `${ b.shape ?? '' } ${ b.where ?? '' } ${ b.layer ?? '' }`.toLowerCase();
		if ( /tie|hoop|spiral|crosstie|stirrup/.test( words ) ) return '.LIGATURE.';
		if ( b.epoxied || /dowel|epoxied/.test( words ) ) return '.ANCHORING.';
		return '.MAIN.';

	};

	const grade = code => code === 'aci' ? 'ASTM A615 Gr 60' : 'CSA G30.18 Gr 400';

	function rebarAssembly( owner, label, rebar, frame, code, hostKey ) {

		if ( ! rebar?.bars?.length ) return null;
		const parts = [];
		let n = 0;
		for ( const b of rebar.bars ) {

			const { db, kg } = barOf( b.size );
			const area = Math.PI * db * db / 4;
			b.runs.forEach( ( local, i ) => {

				const run = cleanRun( local.map( p => inFrame( frame, p ) ) );
				if ( run.length < 2 ) return;
				const length = runLength( run );
				const id = w.add( `IFCREINFORCINGBAR(${ str( guidOf( `${ key }|bar|${ hostKey }|${ b.mark }|${ i }` ) ) },$,${ str( `${ b.mark } ${ b.size }` ) },${ str( b.where ?? b.layer ?? null ) },${ str( b.shape ?? 'straight' ) },${ ref( placement() ) },${ ref( shape( [ diskSolid( run, db / 2 ) ], 'AdvancedSweptSolid', 'rebar' ) ) },${ str( b.mark ) },${ str( grade( code ) ) },${ real( db ) },${ real( area ) },${ real( b.length ?? length ) },${ barType( b ) },.DEFORMED.)` );
				pset( { id, key: `${ hostKey }|${ b.mark }|${ i }` }, 'WorldDrive_Bar', { Mark: b.mark, Size: b.size, Shape: b.shape ?? 'straight', Where: b.where ?? b.layer ?? '', Host: label, BarMass: Math.round( length * kg * 100 ) / 100 } );
				madeOf( `Reinforcing steel ${ grade( code ) }`, 'Steel', id );
				parts.push( id );
				n ++;
				counts.rebarKg += length * kg;

			} );

		}

		if ( ! parts.length ) return null;
		const assembly = w.add( `IFCELEMENTASSEMBLY(${ str( guidOf( `${ key }|rebar|${ hostKey }` ) ) },$,${ str( `${ label } rebar` ) },${ str( `The bars in ${ label }, as World Drive Build places them` ) },$,${ ref( placement() ) },$,${ str( label ) },.SITE.,.REINFORCEMENT_UNIT.)` );
		aggregates.push( { whole: assembly, parts, key: `rebar|${ hostKey }` } );
		contained.push( assembly );
		pset( { id: assembly, key: `rebar|${ hostKey }` }, 'WorldDrive_Rebar', { Host: label, Bars: n, RebarMass: Math.round( ( rebar.total ?? 0 ) * 10 ) / 10, Grade: grade( code ) } );
		counts.bars += n;
		counts.assemblies ++;
		return assembly;

	}

	// --- concrete ------------------------------------------------------------------------------------

	const concreteName = params => `Concrete ${ params.fc ?? 35 } MPa`;

	function concreteElement( item, k, { ifcClass, type, common, objectType, label, status, tiers, params, style, volume, description } ) {

		const solids = tiers.map( t => tierSolid( t.rings, t.bottom, t.top ) ).filter( Boolean );
		if ( ! solids.length ) return null;
		const hostKey = `${ itemKey( item, k ) }${ status === 'DEMOLISH' && params.__part ? '|demo' : '' }`;
		const guid = str( guidOf( `${ key }|element|${ hostKey }` ) );
		const placed = ref( placement() );
		const rep = ref( shape( solids, 'SweptSolid', style ) );
		const tag = str( item.id ?? null );
		let id;
		if ( ifcClass === 'IFCBUILDINGELEMENTPROXY' ) id = w.add( `IFCBUILDINGELEMENTPROXY(${ guid },$,${ str( label ) },${ str( description ) },${ str( objectType ) },${ placed },${ rep },${ tag },.USERDEFINED.)` );
		else id = w.add( `${ ifcClass }(${ guid },$,${ str( label ) },${ str( description ) },${ str( objectType ) },${ placed },${ rep },${ tag },${ type })` );
		contained.push( id );
		madeOf( status === 'NEW' ? concreteName( params ) : 'Concrete (existing)', 'Concrete', id );
		const object = { id, key: hostKey };
		pset( object, common, { Reference: label, Status: status, LoadBearing: true } );
		if ( status === 'NEW' ) pset( object, 'Pset_ConcreteElementGeneral', { CastingMethod: 'INSITU', StrengthClass: `${ params.fc ?? 35 } MPa`, ExposureClass: params.exposure, ReinforcementStrengthClass: grade( params.code ) } );
		quantities( object, `Qto_${ common.replace( /^Pset_|Common$/g, '' ) }BaseQuantities`, { volume } );
		counts.elements ++;
		if ( status === 'NEW' ) counts.concreteM3 += volume ?? 0;
		return object;

	}

	const checksText = flags => ( flags ?? [] ).filter( f => f && f.level !== 'note' ).map( f => `${ f.level }: ${ f.text }` ).join( ' | ' );
	const volumeOf = tiers => tiers.reduce( ( sum, t ) => {

		const rings = t.rings.map( cleanRing ).filter( r => r.length >= 3 ).sort( ( a, b ) => Math.abs( signedArea( b ) ) - Math.abs( signedArea( a ) ) );
		const area = rings.length ? Math.abs( signedArea( rings[ 0 ] ) ) - rings.slice( 1 ).reduce( ( s, r ) => s + Math.abs( signedArea( r ) ), 0 ) : 0;
		return sum + area * ( t.top - t.bottom );

	}, 0 );

	// Equipment's shapes written so far (shape -> its map), and how many of each key (equipmentElement).
	const maps = new Map();
	const placed = new Map();

	items.forEach( ( item, k ) => {

		if ( shapes?.has( item ) ) {

			equipmentElement( item, shapes.get( item ), phaseWords( item ) );
			return;

		}

		if ( ! item?.params ) {

			skipped[ item?.kind ?? 'item' ] = ( skipped[ item?.kind ?? 'item' ] ?? 0 ) + 1;
			return;

		}

		const phase = phaseWords( item );
		if ( isPourItem( item ) ) {

			const design = designs?.get( item ) ?? pourWorks( item, items );
			const params = pourParams( item );
			const [ ifcClass, type, common, words ] = CLASSES[ item.kind ]( params );
			const status = params.status === 'existing' ? 'EXISTING' : params.status === 'demo' ? 'DEMOLISH' : 'NEW';
			const label = params.label || item.name || item.kind;
			const tiers = tiersOnSite( item, items, design.levels );
			// A slab's drops, hung under its soffit.
			if ( item.kind === SLAB ) {

				const site = toSite( item );
				for ( const [ u, v, w0, l, depth ] of params.drops ?? [] ) tiers.push( { rings: [ [ [ u - w0 / 2, v - l / 2 ], [ u + w0 / 2, v - l / 2 ], [ u + w0 / 2, v + l / 2 ], [ u - w0 / 2, v + l / 2 ] ].map( site ) ], bottom: design.levels.bottom - depth, top: design.levels.bottom } );

			}

			const object = concreteElement( item, k, { ifcClass, type, common, objectType: words, label, status, tiers, params, style: status === 'NEW' ? 'concrete' : status === 'DEMOLISH' ? 'demo' : 'existing', volume: design.shape?.volume ?? volumeOf( tiers ), description: params.section === 'round' ? 'Round column' : null } );
			if ( ! object ) return;
			pset( object, 'WorldDrive_Pour', { Label: label, Kind: words, Pour: params.pour, Stage: params.stage, PhaseFrom: phase.from, PhaseTo: phase.to, BottomEL: el + design.levels.bottom, TopEL: el + design.levels.top, OrderVolume: design.order?.total, RebarMass: design.rebar?.total, Checks: checksText( design.flags ), SourceId: item.id } );
			if ( status === 'NEW' ) rebarAssembly( item, label, design.rebar, pourFrame( item, design.levels.bottom ), params.code, itemKey( item, k ) );
			return;

		}

		if ( isExtrudeItem( item ) ) {

			const design = extrudeWorks( item, items );
			const params = normaliseExtrude( item.params );
			const status = params.status === 'existing' ? 'EXISTING' : params.status === 'demo' ? 'DEMOLISH' : 'NEW';
			const label = params.label || item.name || EXTRUDE;
			const levels = levelsOf( item, items );
			const tiers = tiersOnSite( item, items, levels );
			const object = concreteElement( item, k, { ifcClass: 'IFCFOOTING', type: '.USERDEFINED.', common: 'Pset_FootingCommon', objectType: 'extruded pour', label, status, tiers, params, style: status === 'NEW' ? 'concrete' : status === 'DEMOLISH' ? 'demo' : 'existing', volume: status === 'NEW' ? design.shape.volume : volumeOf( tiers ), description: `${ tiers.length } tier${ tiers.length === 1 ? '' : 's' }, extruded between levels` } );
			if ( object ) {

				pset( object, 'WorldDrive_Pour', { Label: label, Kind: 'extruded pour', Pour: params.pour, PhaseFrom: phase.from, PhaseTo: phase.to, BottomEL: el + levels.bottom, TopEL: el + levels.top, OrderVolume: design.order?.total, RebarMass: design.rebar?.total, SourceId: item.id } );
				if ( status === 'NEW' ) rebarAssembly( item, label, design.rebar, pourFrame( item, design.levels.bottom ), params.code, itemKey( item, k ) );

			}

			if ( status === 'EXISTING' && levels.whole !== undefined ) demoAbove( item, k, label, tiersOf( params ), levels, params );
			return;

		}

		if ( item.kind === EXISTING ) {

			const params = normaliseExisting( item.params );
			const status = params.status === 'demo' ? 'DEMOLISH' : 'EXISTING';
			const levels = levelsOf( item, items );
			const tiers = tiersOnSite( item, items, levels );
			const object = concreteElement( item, k, { ifcClass: 'IFCBUILDINGELEMENTPROXY', common: 'Pset_BuildingElementProxyCommon', objectType: 'existing structure', label: params.label || item.name, status, tiers, params, style: status === 'DEMOLISH' ? 'demo' : 'existing', volume: volumeOf( tiers ), description: params.condition ? `Condition: ${ params.condition }` : null } );
			if ( object ) pset( object, 'WorldDrive_Existing', { Label: params.label, Condition: params.condition, BottomEL: el + levels.bottom, TopEL: el + levels.top, CutEL: levels.whole !== undefined ? el + levels.top : null, PhaseFrom: phase.from, PhaseTo: phase.to, SourceId: item.id } );
			// Cut for partial demo: what's over the cut, to come out.
			if ( status === 'EXISTING' && levels.whole !== undefined ) demoAbove( item, k, params.label || item.name, tiersOf( params ), levels, params );
			return;

		}

		if ( item.kind === EMBED ) {

			embedAssembly( item, k, phase );
			return;

		}

		if ( item.kind === 'solid' && bodies?.get( item )?.mesh && solidElement( item, k, bodies.get( item ).mesh, phase ) ) return;

		skipped[ item.kind ] = ( skipped[ item.kind ] ?? 0 ) + 1;

	} );

	// What's over an existing structure's cut, a demolish element of its own.
	function demoAbove( item, k, label, kept, levels, params ) {

		const site = toSite( item );
		const above = workTiers( kept, { bottom: levels.bottom, top: levels.whole }, ring => ring.map( site ) ).map( t => ( { ...t, bottom: Math.max( t.bottom, levels.top ) } ) ).filter( t => t.top - t.bottom > 1e-3 );
		const object = concreteElement( item, k, { ifcClass: 'IFCBUILDINGELEMENTPROXY', common: 'Pset_BuildingElementProxyCommon', objectType: 'existing structure, demo over its cut', label: `${ label } demo`, status: 'DEMOLISH', tiers: above, params: { ...params, __part: true }, style: 'demo', volume: volumeOf( above ), description: `Over its saw cut at EL ${ ( el + levels.top ).toFixed( 3 ) }` } );
		if ( object ) pset( object, 'WorldDrive_Existing', { Label: label, CutEL: el + levels.top, SourceId: item.id } );

	}

	// --- anchor rods ---------------------------------------------------------------------------------

	function embedAssembly( item, k, phase ) {

		const params = normaliseEmbed( item.params );
		const label = params.label || item.name || 'Anchor rods';
		const pour = params.on ? items.find( other => other.id === params.on ) ?? null : null;
		const levels = pour ? levelsOf( pour, items ) : null;
		let frame;
		if ( ! onTop( params ) ) {

			const at = pour ? facePlacement( params, sideFaces( pour, items, levels ), levels.top ) : null;
			if ( ! at ) {

				skipped[ 'anchor rods in a face that isn\'t there' ] = ( skipped[ 'anchor rods in a face that isn\'t there' ] ?? 0 ) + 1;
				return;

			}

			const t = at.turn * Math.PI / 180;
			const right = [ at.right[ 0 ], at.right[ 1 ], 0 ];
			const up = [ 0, 0, 1 ];
			frame = {
				o: at.origin,
				x: [ 0, 1, 2 ].map( i => right[ i ] * Math.cos( t ) - up[ i ] * Math.sin( t ) ),
				y: [ at.out[ 0 ], at.out[ 1 ], 0 ],
				z: [ 0, 1, 2 ].map( i => - right[ i ] * Math.sin( t ) - up[ i ] * Math.cos( t ) ),
			};

		} else {

			const top = levels ? levels.top : params.top ?? Number( item.up ) ?? 0;
			frame = pourFrame( item, Number.isFinite( top ) ? top : 0 );

		}

		const hostKey = itemKey( item, k );
		const parts = [];
		const d = rodDiameter( params );
		const end = params.projection + nutAllowance( d );
		const post = params.install === 'post-installed' || ( pour && params.install !== 'cast-in' && ( pour.kind === EXISTING || pour.params?.status === 'existing' ) );
		rodSpots( params ).forEach( ( [ u, v ], i ) => {

			const run = [ [ u, - params.embed, - v ], [ u, end, - v ] ].map( p => inFrame( frame, p ) );
			const id = w.add( `IFCMECHANICALFASTENER(${ str( guidOf( `${ key }|rod|${ hostKey }|${ i }` ) ) },$,${ str( `${ label } rod ${ i + 1 }` ) },${ str( `${ params.size } anchor rod, ${ Math.round( params.embed * 1000 ) } embed, ${ Math.round( params.projection * 1000 ) } projection${ post ? ', post-installed (drilled and bonded)' : ', cast in' }` ) },$,${ ref( placement() ) },${ ref( shape( [ diskSolid( run, d / 2 ) ], 'AdvancedSweptSolid', 'rod' ) ) },${ str( label ) },${ real( d ) },${ real( params.embed + end ) },.ANCHORBOLT.)` );
			madeOf( 'Anchor rod steel (ASTM F1554)', 'Steel', id );
			parts.push( id );
			counts.rods ++;

		} );

		// Bars beside each rod (anchor reinforcement): straight, from 40 mm in, into the concrete.
		const bar = barOf( params.barSize );
		barSpots( params ).forEach( ( [ u, v ], i ) => {

			const run = [ [ u, - 0.04, - v ], [ u, - 0.04 - params.barLength, - v ] ].map( p => inFrame( frame, p ) );
			const id = w.add( `IFCREINFORCINGBAR(${ str( guidOf( `${ key }|rodbar|${ hostKey }|${ i }` ) ) },$,${ str( `${ label } bar ${ i + 1 } ${ params.barSize }` ) },${ str( 'anchor reinforcement beside a rod' ) },'straight',${ ref( placement() ) },${ ref( shape( [ diskSolid( run, bar.db / 2 ) ], 'AdvancedSweptSolid', 'rebar' ) ) },${ str( label ) },${ str( grade( pour?.params?.code ) ) },${ real( bar.db ) },${ real( Math.PI * bar.db * bar.db / 4 ) },${ real( params.barLength ) },.ANCHORING.,.DEFORMED.)` );
			madeOf( `Reinforcing steel ${ grade( pour?.params?.code ) }`, 'Steel', id );
			parts.push( id );
			counts.bars ++;
			counts.rebarKg += params.barLength * bar.kg;

		} );

		// The plate, on its grout.
		const grout = plateGrouted( params ) ? params.grout : 0;
		if ( params.plateWidth > 0 && params.plateLength > 0 ) {

			if ( grout > 0 ) {

				const id = w.add( `IFCBUILDINGELEMENTPROXY(${ str( guidOf( `${ key }|grout|${ hostKey }` ) ) },$,${ str( `${ label } grout` ) },${ str( `Non-shrink grout under the plate, ${ Math.round( grout * 1000 ) } mm` ) },'grout',${ ref( placement() ) },${ ref( shape( [ boxSolid( frame, [ 0, 0 ], params.plateWidth + 0.1, params.plateLength + 0.1, 0, grout ) ], 'SweptSolid', 'grout' ) ) },${ str( label ) },.USERDEFINED.)` );
				madeOf( 'Non-shrink cementitious grout', 'Grout', id );
				parts.push( id );
				counts.grout ++;

			}

			const id = w.add( `IFCPLATE(${ str( guidOf( `${ key }|plate|${ hostKey }` ) ) },$,${ str( `${ label } plate` ) },${ str( `${ Math.round( params.plateWidth * 1000 ) } x ${ Math.round( params.plateLength * 1000 ) } x ${ Math.round( params.plateThickness * 1000 ) } base plate` ) },'base plate',${ ref( placement() ) },${ ref( shape( [ boxSolid( frame, [ 0, 0 ], params.plateWidth, params.plateLength, grout, grout + params.plateThickness ) ], 'SweptSolid', 'plate' ) ) },${ str( label ) },.USERDEFINED.)` );
			madeOf( 'Steel plate', 'Steel', id );
			parts.push( id );
			counts.plates ++;

		}

		if ( ! parts.length ) return;
		const into = pour ? pour.params?.label || pour.name || '' : '';
		const assembly = w.add( `IFCELEMENTASSEMBLY(${ str( guidOf( `${ key }|embed|${ hostKey }` ) ) },$,${ str( label ) },${ str( `Anchor rods${ into ? ` set in ${ into }` : '' }${ onTop( params ) ? '' : `, face ${ params.face }` }` ) },'anchor rods',${ ref( placement() ) },$,${ str( label ) },.SITE.,.USERDEFINED.)` );
		aggregates.push( { whole: assembly, parts, key: `embed|${ hostKey }` } );
		contained.push( assembly );
		counts.assemblies ++;
		pset( { id: assembly, key: `embed|${ hostKey }` }, 'WorldDrive_AnchorRods', { Label: label, RodSize: params.size, Rods: rodSpots( params ).length, EmbedLength: params.embed, ProjectionLength: params.projection, Install: post ? 'post-installed' : 'cast-in', Adhesive: post ? params.adhesive : null, SetIn: into, Face: onTop( params ) ? 'top' : String( params.face ), PhaseFrom: phase.from, PhaseTo: phase.to, SourceId: item.id } );

	}

	// --- a solid (solids.js), as its faces: a faceted B-rep -----------------------------------------

	function solidElement( item, k, mesh, phase ) {

		const { numProp, vertProperties: vp } = mesh;
		const faces = facesOf( mesh );
		if ( faces.length < 4 ) return null;
		const points = new Map();
		const pointOf = i => {

			if ( ! points.has( i ) ) points.set( i, point3( [ vp[ i * numProp ], vp[ i * numProp + 1 ], zOf( vp[ i * numProp + 2 ] ) ] ) );
			return points.get( i );

		};
		const ifcFaces = faces.map( ( { loops } ) => {

			const bounds = loops.map( ( loop, j ) => {

				const poly = w.add( `IFCPOLYLOOP(${ refs( loop.map( pointOf ) ) })` );
				return w.add( `${ j ? 'IFCFACEBOUND' : 'IFCFACEOUTERBOUND' }(${ ref( poly ) },.T.)` );

			} );
			return w.add( `IFCFACE(${ refs( bounds ) })` );

		} );
		const shell = w.add( `IFCCLOSEDSHELL(${ refs( ifcFaces ) })` );
		const brep = w.add( `IFCFACETEDBREP(${ ref( shell ) })` );
		const label = item.params?.label || item.name || 'Solid';
		const hostKey = itemKey( item, k );
		const id = w.add( `IFCBUILDINGELEMENTPROXY(${ str( guidOf( `${ key }|solid|${ hostKey }` ) ) },$,${ str( label ) },${ str( `Solid (${ item.params?.shape ?? 'extrude' })` ) },'solid',${ ref( placement() ) },${ ref( shape( [ brep ], 'Brep', 'solid' ) ) },${ str( item.id ?? null ) },.USERDEFINED.)` );
		contained.push( id );
		const object = { id, key: `solid|${ hostKey }` };
		const volume = meshVolume( mesh );
		pset( object, 'Pset_BuildingElementProxyCommon', { Reference: label }, 'Pset_BuildingElementProxyCommon|solid' );
		pset( object, 'WorldDrive_Solid', { Label: label, MadeBy: item.params?.shape, PhaseFrom: phase.from, PhaseTo: phase.to, SourceId: item.id } );
		quantities( object, 'Qto_BuildingElementProxyBaseQuantities', { volume } );
		counts.solids ++;
		return object;

	}

	// --- equipment: a model's triangles, once, wherever it stands ------------------------------------

	// A shape's triangles as a map (IfcRepresentationMap) every placing of it is drawn from.
	function mapOf( shape ) {

		if ( maps.has( shape ) ) return maps.get( shape );
		const sets = shape.sets.map( ( { colour, points, tris } ) => {

			const at = w.add( `IFCCARTESIANPOINTLIST3D(${ list( points.map( p => list( p.map( v => real( Math.round( v * 1000 ) / 1000 ) ) ) ) ) })` );
			const set = w.add( `IFCTRIANGULATEDFACESET(${ ref( at ) },$,.F.,${ list( tris.map( t => list( t.map( i => i + 1 ) ) ) ) },$)` );
			w.add( `IFCSTYLEDITEM(${ ref( set ) },(${ ref( styleOf( `equipment ${ colour.map( real ).join( ' ' ) }`, colour ) ) }),$)` );
			return set;

		} );
		const rep = w.add( `IFCSHAPEREPRESENTATION(${ ref( body ) },'Body','Tessellation',${ refs( sets ) })` );
		maps.set( shape, w.add( `IFCREPRESENTATIONMAP(${ ref( world ) },${ ref( rep ) })` ) );
		return maps.get( shape );

	}

	function equipmentElement( item, { shape, frame, copies = null, category = null, objectType = 'equipment' }, phase ) {

		const map = mapOf( shape );
		const label = item.params?.label || item.name || 'Equipment';
		// As it stands: its heading, and tilted if it was left on a slope.
		const at = w.add( `IFCAXIS2PLACEMENT3D(${ ref( point3( [ frame.o[ 0 ], frame.o[ 1 ], zOf( frame.o[ 2 ] ) ] ) ) },${ ref( dir( frame.z ) ) },${ ref( dir( frame.x ) ) })` );
		const own = w.add( `IFCLOCALPLACEMENT(${ ref( storeyPlacement ) },${ ref( at ) })` );
		const mapped = ( copies ?? [ { o: [ 0, 0, 0 ], x: [ 1, 0, 0 ], z: [ 0, 0, 1 ] } ] ).map( ( { o, x, z } ) => {

			const y = [ z[ 1 ] * x[ 2 ] - z[ 2 ] * x[ 1 ], z[ 2 ] * x[ 0 ] - z[ 0 ] * x[ 2 ], z[ 0 ] * x[ 1 ] - z[ 1 ] * x[ 0 ] ];
			const to = w.once( `IFCCARTESIANTRANSFORMATIONOPERATOR3D(${ ref( dir( x ) ) },${ ref( dir( y ) ) },${ ref( point3( o ) ) },1.,${ ref( dir( z ) ) })` );
			return w.add( `IFCMAPPEDITEM(${ ref( map ) },${ ref( to ) })` );

		} );
		const rep = w.add( `IFCSHAPEREPRESENTATION(${ ref( body ) },'Body','MappedRepresentation',${ refs( mapped ) })` );
		const drawn = w.add( `IFCPRODUCTDEFINITIONSHAPE($,$,(${ ref( rep ) }))` );
		// Its own id, or what and where it is (library items rarely have one): not its place in the
		// list, so taking one thing out doesn't give everything after it a new GlobalId.
		let hostKey = item.id || `${ item.library || item.url || item.kind || '' }|${ label }|${ real( item.east ?? 0 ) }|${ real( item.north ?? 0 ) }`;
		const same = placed.get( hostKey ) ?? 0;
		placed.set( hostKey, same + 1 );
		if ( same ) hostKey += `|${ same + 1 }`;
		const id = w.add( `IFCBUILDINGELEMENTPROXY(${ str( guidOf( `${ key }|equipment|${ hostKey }` ) ) },$,${ str( label ) },${ str( category ) },${ str( objectType ) },${ ref( own ) },${ ref( drawn ) },${ str( item.id ?? null ) },.USERDEFINED.)` );
		contained.push( id );
		const object = { id, key: `equipment|${ hostKey }` };
		const [ width, length, height ] = shape.size;
		pset( object, 'Pset_BuildingElementProxyCommon', { Reference: label } );
		pset( object, 'WorldDrive_Equipment', { Label: label, Category: category, LibraryItem: item.library ?? item.params?.item ?? null, Copies: copies?.length ?? null, OverallLength: length, OverallWidth: width, OverallHeight: height, Heading: Number( item.heading ) || 0, BaseEL: zOf( frame.o[ 2 ] ), PhaseFrom: phase.from, PhaseTo: phase.to, SourceId: item.id } );
		counts.equipment += copies?.length ?? 1;
		return object;

	}

	// --- relations -----------------------------------------------------------------------------------

	for ( const { whole, parts, key: k } of aggregates ) w.add( `IFCRELAGGREGATES(${ str( guidOf( `${ key }|agg|${ k }` ) ) },$,$,$,${ ref( whole ) },${ refs( parts ) })` );
	if ( contained.length ) w.add( `IFCRELCONTAINEDINSPATIALSTRUCTURE(${ str( guidOf( `${ key }|contained` ) ) },$,$,$,${ refs( contained ) },${ ref( storey ) })` );
	for ( const { set, object, key: k } of psets ) w.add( `IFCRELDEFINESBYPROPERTIES(${ str( guidOf( `${ key }|defines|${ k }` ) ) },$,$,$,(${ ref( object ) }),${ ref( set ) })` );
	for ( const [ material, { id, elements } ] of materials ) w.add( `IFCRELASSOCIATESMATERIAL(${ str( guidOf( `${ key }|material|${ material }` ) ) },$,$,$,${ refs( elements ) },${ ref( id ) })` );

	counts.rebarKg = Math.round( counts.rebarKg * 10 ) / 10;
	counts.concreteM3 = Math.round( counts.concreteM3 * 1000 ) / 1000;
	const stamp = time.toISOString().slice( 0, 19 );
	const header = [
		'ISO-10303-21;',
		'HEADER;',
		`FILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');`,
		`FILE_NAME(${ str( `${ fileStem( name ) }.ifc` ) },${ str( stamp ) },(${ str( author || '' ) }),('World Drive Build'),'World Drive Build IFC export','World Drive Build','');`,
		`FILE_SCHEMA(('${ IFC_SCHEMA }'));`,
		'ENDSEC;',
		'DATA;',
	];
	const text = [ ...header, ...w.lines.map( ( line, i ) => `#${ i + 1 }=${ line };` ), 'ENDSEC;', 'END-ISO-10303-21;', '' ].join( '\n' );
	return { text, counts, skipped };

}

// A closed mesh's volume (m³): the signed volumes of its triangles to the origin, added.
function meshVolume( { numProp, vertProperties: vp, triVerts: tv } ) {

	let sum = 0;
	for ( let t = 0; t < tv.length; t += 3 ) {

		const [ a, b, c ] = [ tv[ t ] * numProp, tv[ t + 1 ] * numProp, tv[ t + 2 ] * numProp ];
		sum += vp[ a ] * ( vp[ b + 1 ] * vp[ c + 2 ] - vp[ b + 2 ] * vp[ c + 1 ] )
			- vp[ a + 1 ] * ( vp[ b ] * vp[ c + 2 ] - vp[ b + 2 ] * vp[ c ] )
			+ vp[ a + 2 ] * ( vp[ b ] * vp[ c + 1 ] - vp[ b + 1 ] * vp[ c ] );

	}

	return Math.abs( sum ) / 6;

}

// A file name from a project's name: "b2d2-c32-take-up-pedestals".
export function fileStem( name ) {

	return String( name || 'project' ).normalize( 'NFKD' ).replace( /[^\w\s-]/g, '' ).trim().toLowerCase().replace( /[\s_-]+/g, '-' ).slice( 0, 80 ) || 'project';

}

// Words for what's in it: "5 pours, 312 bars (1,190 kg), 24 anchor rods...".
export function ifcSummary( { counts, skipped } ) {

	const parts = [];
	// (Nothing but equipment: no "0 concrete elements".)
	if ( counts.elements || ! counts.equipment ) parts.push( `${ counts.elements } concrete element${ counts.elements === 1 ? '' : 's' }` );
	if ( counts.bars ) parts.push( `${ counts.bars } bars (${ Math.round( counts.rebarKg ).toLocaleString( 'en' ) } kg)` );
	if ( counts.rods ) parts.push( `${ counts.rods } anchor rods` );
	if ( counts.solids ) parts.push( `${ counts.solids } solid${ counts.solids === 1 ? '' : 's' }` );
	if ( counts.plates ) parts.push( `${ counts.plates } plate${ counts.plates === 1 ? '' : 's' }` );
	if ( counts.equipment ) parts.push( `${ counts.equipment } equipment and other models` );
	const left = Object.entries( skipped ).filter( ( [ kind ] ) => kind !== 'section' && kind !== 'markup' );
	return `${ parts.join( ', ' ) }${ left.length ? `; not in IFC: ${ left.map( ( [ kind, n ] ) => `${ n } ${ kind }` ).join( ', ' ) }` : '' }`;

}
