import { DoubleSide, Group, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import { registerKind } from './kinds.js';
import { useFastRaycast } from './raycast.js';
import { drawnAfterGround } from './models.js';
import { Parts } from './shoring-models.js';
import { FORM_PAINT } from './concrete-models.js';
import { ADHESIVES } from './concrete-design.js';
import { EMBED, PATTERNS, ROD_SIZES, barSpots, embedTakeoff, nextEmbedLabel, normaliseEmbed, nutAllowance, onTop, plateGrouted, rodDiameter, rodSpots, saveEmbed } from './embed-design.js';
import { faceAt, facePlacement, faceWords, sideFaces } from './embed-face.js';
import { levelsOf } from './pour-works.js';
import { BAR_OPTIONS, barOf } from './rebar-sizes.js';
import { embedConcrete } from './takeoff-design.js';
import { ringsOnSite, standing } from './pour-works.js';
import { EXISTING } from './existing-design.js';
import { EXTRUDE } from './extrude-design.js';
import { extrudeLevelsOf } from './extrude-levels.js';
import { insidePolygon } from './polygon.js';
import { elevationText } from './datum.js';
import { sizeText } from './rebar-sizes.js';

// Anchor rods (embed-design.js): a bolt circle or grid of rods set into a pour's top (or existing
// concrete's, drilled and epoxied), with their base plate, the grout under it and sleeves round their
// tops, drawn at real size. Placed with the Anchor rods tool (a click on a pour sets them into it),
// or by the MCP's add_embed; saved as their own kind, following the pour they're in (on: its id) to
// its top. Or in a side face of it (embed-face.js): a click on a pour's side with the tool sets them
// there, level, the plate's middle where it was clicked. Their P panel has their size, pattern, embedment and projection, how they're installed
// (cast in, or post-installed with an adhesive), the plate and grout, and the rod list with the
// checks.
//
// concrete, existing: concrete.js's and existing.js's (a pour's levels, an existing structure's).

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><rect x="8" y="34" width="48" height="26" fill="#b5b1a8"/><rect x="14" y="28" width="36" height="6" fill="#52687c"/><path d="M20 14v40M44 14v40" stroke="#c9ced3" stroke-width="4"/><path d="M16 22h8M40 22h8" stroke="#2b2d30" stroke-width="5"/><path d="M16 54h8M40 54h8" stroke="#2b2d30" stroke-width="4"/></svg>';
const sleeveMaterial = Object.assign( new MeshBasicMaterial( { color: 0x6a8fb0, transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false } ), { userData: { shared: true } } );

export function setUpEmbeds( { models, panel, sidebar, camera = null, datum = null, concrete = null, existing = null, toast } ) {

	const embeds = () => models.entries.filter( e => e.kind === EMBED && ! e.placing );
	const configs = () => models.entries.filter( e => ! e.placing && e.params ).map( e => models.toConfig( e ) );
	// What it's set in, by id: a pour or an existing structure.
	const intoOf = entry => entry.params.on ? models.entries.find( e => e.id === entry.params.on && ! e.placing ) ?? null : null;
	// The level of the concrete's top it stands out of.
	function topOf( entry ) {

		const into = intoOf( entry );
		return ( into ? pourTop( into ) : null ) ?? entry.params.top ?? entry.state.up;

	}

	// A pour's (or existing work's) top as the editor has it, or null.
	function pourTop( into ) {

		if ( concrete?.isPour( into ) ) return concrete.designOf( into ).levels.top;
		// Existing work cut for partial demo: its cut.
		if ( existing && into.kind === EXISTING ) return standing( existing.levelsOf( into ), into.params.status ).top;
		if ( into.kind === EXTRUDE ) return standing( extrudeLevelsOf( into ), into.params.status ).top;
		return null;

	}

	// Of pours under a click on plan, the one whose top was clicked: nearest the click's height (to
	// 5 mm), else the highest; a new pour before existing work. Null for none.
	function topClicked( list, height ) {

		const away = e => {

			const top = pourTop( e ) ?? - Infinity;
			return Number.isFinite( height ) ? Math.round( Math.abs( top - height ) / 0.005 ) : - top;

		};
		const existingWork = e => e.kind === EXISTING || e.params?.status === 'existing' ? 1 : 0;
		return [ ...list ].sort( ( a, b ) => away( a ) - away( b ) || existingWork( a ) - existingWork( b ) )[ 0 ] ?? null;

	}

	// A pour's side faces (embed-face.js), at the editor's levels: { faces, top, shift (the editor's
	// levels less the saved ones') } or null.
	function facesOf( into ) {

		const top = pourTop( into );
		if ( top === null ) return null;
		const config = models.toConfig( into );
		const items = configs();
		const levels = levelsOf( config, items );
		const shift = top - levels.top;
		return { faces: sideFaces( config, items, levels ).map( f => ( { ...f, bottom: f.bottom + shift, top: f.top + shift } ) ), top, shift };

	}

	// Where rods in a side face are (facePlacement's), at the editor's levels, or null.
	function placementOf( entry ) {

		if ( onTop( entry.params ) ) return null;
		const into = intoOf( entry );
		const found = into ? facesOf( into ) : null;
		return found ? facePlacement( entry.params, found.faces, found.top ) : null;

	}

	const _basis = new Matrix4();
	const _inverse = new Matrix4();
	const [ _x, _y, _z, _at ] = [ new Vector3(), new Vector3(), new Vector3(), new Vector3() ];
	function fit( entry ) {

		const content = entry.pivot?.children[ 0 ];
		if ( ! content ) return;
		const at = placementOf( entry );
		// Set in a face its pour hasn't got: not drawn (as if on its top); its P panel and checks say so.
		content.visible = !! at || onTop( entry.params ) || ! intoOf( entry );
		if ( ! at ) {

			content.position.set( 0, topOf( entry ) - entry.state.up, 0 );
			content.quaternion.identity();
			content.scale.setScalar( 1 );
			return;

		}

		// Its frame on the face: its pattern's across (x) turned in the face, y out of it, z down the
		// pattern's v (as buildEmbed draws v along -z). On the site east is -x and north +z.
		const t = at.turn * Math.PI / 180;
		const right = new Vector3( - at.right[ 0 ], 0, at.right[ 1 ] );
		const up = new Vector3( 0, 1, 0 );
		_x.copy( right ).multiplyScalar( Math.cos( t ) ).addScaledVector( up, - Math.sin( t ) );
		_y.set( - at.out[ 0 ], 0, at.out[ 1 ] );
		_z.copy( right ).multiplyScalar( - Math.sin( t ) ).addScaledVector( up, - Math.cos( t ) );
		_at.set( - at.origin[ 0 ], at.origin[ 2 ], at.origin[ 1 ] );
		_basis.makeBasis( _x, _y, _z ).setPosition( _at );
		entry.pivot.updateMatrixWorld( true );
		_inverse.copy( entry.pivot.matrixWorld ).invert();
		_basis.premultiply( _inverse );
		_basis.decompose( content.position, content.quaternion, content.scale );

	}

	const take = entry => {

		const config = models.toConfig( entry );
		return embedTakeoff( entry.params, embedConcrete( config, configs() ) );

	};
	registerKind( EMBED, {
		// Every P panel edit is a step Ctrl+Z takes back (placement.js).
		undoable: true,
		label: 'Anchor rods',
		layer: 'Anchor rods',
		build: params => buildEmbed( params ),
		normalize: normaliseEmbed,
		save: saveEmbed,
		// The pour (or existing work) they're set in, by id: moved, turned, deleted and copied with it
		// (follow.js). A copy pasted without it is set in nothing.
		follows: params => params.on || null,
		pasted: params => ( { ...params, on: '', face: 0 } ),
		// On the ground under it until fit() raises it to the concrete's top.
		snap: 'median',
		solid: false,
		buildOnly: true,
		shownOutsideBuild: () => true,
		fields: [
			{ key: 'label', label: 'label', type: 'text', section: 'Rods' },
			{ key: 'face', label: 'face (0 = its top)', min: 0, max: 999, step: 1, section: 'Face' },
			{ key: 'along', label: 'across the face (m, right +)', min: - 100, max: 100, step: 0.005, when: p => p.face > 0, section: 'Face' },
			{ key: 'below', label: 'below the top (m)', min: 0, max: 100, step: 0.005, when: p => p.face > 0, section: 'Face' },
			{ key: 'turn', label: 'turned in the face (°)', min: - 180, max: 180, step: 0.5, when: p => p.face > 0, section: 'Face' },
			{ key: 'size', label: 'rod size', options: Object.fromEntries( Object.keys( ROD_SIZES ).map( s => [ s, s ] ) ), section: 'Rods' },
			{ key: 'pattern', label: 'pattern', options: { 'bolt circle': PATTERNS[ 0 ], 'grid': PATTERNS[ 1 ] }, section: 'Rods' },
			{ key: 'diameter', label: 'bolt circle (m)', min: 0.05, max: 5, step: 0.01, when: p => p.pattern === 'circle', section: 'Rods' },
			{ key: 'count', label: 'rods', min: 1, max: 64, step: 1, when: p => p.pattern === 'circle', section: 'Rods' },
			{ key: 'rows', label: 'rows', min: 1, max: 20, step: 1, when: p => p.pattern === 'grid', section: 'Rods' },
			{ key: 'cols', label: 'columns', min: 1, max: 20, step: 1, when: p => p.pattern === 'grid', section: 'Rods' },
			{ key: 'spacingX', label: 'across (m)', min: 0.02, max: 5, step: 0.01, when: p => p.pattern === 'grid', section: 'Rods' },
			{ key: 'spacingY', label: 'along (m)', min: 0.02, max: 5, step: 0.01, when: p => p.pattern === 'grid', section: 'Rods' },
			{ key: 'embed', label: 'embedded (m)', min: 0.03, max: 3, step: 0.01, section: 'Rods' },
			{ key: 'projection', label: 'out of the concrete (m)', min: 0.01, max: 2, step: 0.01, section: 'Rods' },
			{ key: 'sleeveDia', label: 'sleeves (m across, 0 = none)', min: 0, max: 0.3, step: 0.005, section: 'Rods' },
			{ key: 'sleeveLength', label: 'sleeves long (m)', min: 0, max: 2, step: 0.01, when: p => p.sleeveDia > 0, section: 'Rods' },
			{ key: 'install', label: 'installed', options: { 'cast in new, drilled into existing': '', 'cast in': 'cast-in', 'post-installed (drilled, adhesive)': 'post-installed' }, section: 'Rods' },
			{ key: 'adhesive', label: 'adhesive', options: Object.fromEntries( Object.entries( ADHESIVES ).map( ( [ key, a ] ) => [ `${ a.name } (${ a.cartridge } mL)`, key ] ) ), when: p => p.install !== 'cast-in', section: 'Rods' },
			{ key: 'template', label: 'setting template', type: 'boolean', when: p => p.install !== 'post-installed', section: 'Rods' },
			{ key: 'barsPerRod', label: 'bars at each rod (0 = none)', min: 0, max: 4, step: 1, section: 'Rods' },
			{ key: 'barSize', label: 'their size', options: { ...BAR_OPTIONS( 'csa' ), ...BAR_OPTIONS( 'aci' ) }, when: p => p.barsPerRod > 0, section: 'Rods' },
			{ key: 'barLength', label: 'their length (m)', min: 0.2, max: 6, step: 0.05, when: p => p.barsPerRod > 0, section: 'Rods' },
			{ key: 'plateWidth', label: 'base plate across (m, 0 = none)', min: 0, max: 3, step: 0.01, section: 'Plate' },
			{ key: 'plateLength', label: 'base plate along (m)', min: 0, max: 3, step: 0.01, when: p => p.plateWidth > 0, section: 'Plate' },
			{ key: 'plateThickness', label: 'base plate thick (m)', min: 0.005, max: 0.15, step: 0.001, when: p => p.plateWidth > 0, section: 'Plate' },
			// Grout under a plate on the concrete's top only: a plate on a side face takes none.
			{ key: 'grout', label: 'non-shrink grout under it (m)', min: 0, max: 0.2, step: 0.005, when: p => p.plateWidth > 0 && onTop( p ), section: 'Plate' },
		],
		readoutsSection: 'Takeoff',
		readouts: [
			{ label: 'set in', get: entry => {

				const into = intoOf( entry );
				const at = placementOf( entry );
				if ( into && at ) return `${ into.params.label || into.state.name }, ${ faceWords( at.face ) }: the plate's middle at ${ elevationText( at.origin[ 2 ], datum?.el ?? null ) }`;
				if ( into && ! onTop( entry.params ) ) return `${ into.params.label || into.state.name } has no face ${ entry.params.face }`;
				return `${ into ? `${ into.params.label || into.state.name } (its top, ${ elevationText( topOf( entry ), datum?.el ?? null ) })` : `nothing: at ${ elevationText( topOf( entry ), datum?.el ?? null ) }` }`;

			} },
			{ label: 'rods', get: entry => {

				const t = take( entry );
				// Sizes as the pour they're in writes them: mm by CSA, inches by ACI.
				const mm = m => sizeText( m, t.code );
				return `${ t.rods.map( r => `${ r.mark }: ${ r.count } × ${ r.size } × ${ mm( r.length ) }` ).join( '; ' ) }${ t.bars ? `; ${ t.bars.mark }: ${ t.bars.count } × ${ t.bars.size } × ${ mm( t.bars.length ) } (${ t.bars.kg } kg)` : '' }; ${ t.nuts } nuts, ${ t.washers } washers${ t.template ? ', a template' : '' }${ t.adhesive ? `; ${ t.hole.count } holes ${ t.hole.words } × ${ mm( t.hole.depth ) }, ${ t.adhesive.cartridges } × ${ t.adhesive.cartridge } mL ${ t.adhesive.key }` : '' }${ t.grout ? `; grout ${ t.grout.volume.toFixed( 3 ) } m³ (${ t.grout.bags } bags)` : '' }`;

			} },
			{ label: 'checks', note: true, section: 'Notes', get: entry => take( entry ).flags.map( f => `${ f.text } (${ f.source })` ).join( ' ' ) },
		],
	} );
	// Moved or turned with the pour they're in, deleted and copied with it: follow.js, by their kind's
	// follows.

	// A pour gaining or losing rods redraws its bars: a pedestal with rods in it laps none above
	// (rebar-design.js lapsAbove).
	const setIn = new WeakMap(); // rods -> { on: the id of what they were set in, plated, top }, last seen
	const redrawInto = id => {

		const into = id ? models.entries.find( e => e.id === id && ! e.placing ) : null;
		if ( into && concrete?.isPour( into ) ) {

			concrete.fit( into );
			panel.refresh?.( into );

		}

	};
	// Whether a pour is the one with this id, or stands on it (on what stands on it...: levelBy
	// 'footing', on), four deep.
	const leansOn = ( host, id ) => {

		for ( let at = host, n = 0; at && n < 5; n ++ ) {

			if ( at.id === id ) return true;
			at = at.params?.levelBy === 'footing' && at.params.on ? models.entries.find( e => e.id === at.params.on && ! e.placing ) ?? null : null;

		}

		return false;

	};
	const rodsMoved = entry => {

		// Grout under their plate, too: it's the pour's grout there (pour-works.js groutOf).
		// On its top or in a side face: a pedestal's bars stop under rods on its top only.
		const was = setIn.get( entry ) ?? { on: '', plated: false, top: true };
		const now = models.entries.includes( entry ) ? { on: entry.params.on ?? '', plated: plateGrouted( entry.params ), top: onTop( entry.params ) } : { on: '', plated: false, top: true };
		if ( was.on === now.on && was.plated === now.plated && was.top === now.top ) return;
		setIn.set( entry, now );
		redrawInto( was.on );
		if ( now.on !== was.on ) redrawInto( now.on );

	};
	models.addEventListener( 'add', ( { entry } ) => {

		if ( entry.kind === EMBED ) {

			fit( entry );
			rodsMoved( entry );

		}

	} );
	models.addEventListener( 'remove', ( { entry } ) => entry.kind === EMBED && rodsMoved( entry ) );
	models.addEventListener( 'change', ( { entry } ) => {

		if ( entry.kind === EMBED ) {

			fit( entry );
			rodsMoved( entry );

		}

		// The pour they're in moved, or its levels changed, or those of what it stands on (a pedestal on
		// a footing made deeper): they follow its top.
		else if ( entry.id ) for ( const e of embeds() ) if ( leansOn( intoOf( e ), entry.id ) ) fit( e );

	} );
	datum?.onChange( () => {

		for ( const entry of embeds() ) panel.refresh?.( entry );

	} );

	const addTool = () => sidebar.addTool( {
		name: 'Anchor rods',
		hint: 'Click a pour\'s top, or its side',
		title: 'Click a pour (or an existing structure) to set anchor rods in its top: four 3/4" rods in a 300 mm bolt circle, 300 mm embedded and 150 mm out. Click its side for an embed plate there, the rods level into it, its middle where you click. Press P for their size, a grid, the face and where on it, bars at each rod, the base plate and grout, and the rod list with its checks.',
		icon: ICON,
		mode: 'point',
		onDone: async ( { east, north, height } ) => {

			const pours = models.entries.filter( e => ! e.placing && ( concrete?.isPour( e ) || e.kind === EXISTING || e.kind === EXTRUDE ) );
			// A click on a pour's side: in that face, its plate's middle where it was clicked.
			let side = null;
			if ( Number.isFinite( height ) ) for ( const e of pours ) {

				const found = facesOf( e );
				const face = found ? faceAt( found.faces, [ east, north ], height, found.top ) : null;
				if ( face ) {

					// The click lands on the forms (about 0.1 m out) or the face: slide it along the view
					// ray onto the face's plane, so its level is where the face was pointed at.
					if ( camera ) {

						const ray = [ east + camera.position.x, north - camera.position.z, height - camera.position.y ];
						const across = ray[ 0 ] * face.out[ 0 ] + ray[ 1 ] * face.out[ 1 ];
						const off = ( east - face.mid[ 0 ] ) * face.out[ 0 ] + ( north - face.mid[ 1 ] ) * face.out[ 1 ];
						if ( Math.abs( across ) > 1e-6 ) {

							const t = off / across;
							if ( Math.abs( t ) < 0.5 ) {

								east -= t * ray[ 0 ];
								north -= t * ray[ 1 ];
								height -= t * ray[ 2 ];

							}

						}

					}

					const r005 = v => Math.round( v / 0.005 ) * 0.005;
					const along = ( east - face.mid[ 0 ] ) * face.right[ 0 ] + ( north - face.mid[ 1 ] ) * face.right[ 1 ];
					side = { into: e, params: { face: face.n, along: Math.round( r005( along ) * 1000 ) / 1000, below: Math.round( r005( found.top - height ) * 1000 ) / 1000 }, words: faceWords( face ) };
					break;

				}

			}

			// Else on a top: of the pours under the point on plan, the one whose top is nearest where it
			// was clicked (a column's, not the footing's or existing work's under it), else the highest;
			// a new pour before existing work at the same top.
			const under = pours.filter( e => ( ringsOnSite( models.toConfig( e ) ) ?? [] ).some( ring => insidePolygon( ring, east, north ) ) );
			const into = side?.into ?? topClicked( under, height );
			const label = nextEmbedLabel( embeds().map( e => e.params.label ) );
			const params = { label, ...into ? { on: models.idOf( into ) } : {}, ...side?.params };
			const entry = await models.load( { kind: EMBED, name: label, params, east, north, heading: into?.state.heading ?? 0, up: null } );
			toast?.( side ? `${ label }: anchor rods in ${ into.params.label || into.state.name }'s ${ side.words }. Press P for their size, pattern and where on the face.` : into ? `${ label }: anchor rods set in ${ into.params.label || into.state.name }. Press P for their size and pattern.` : `${ label }: anchor rods (in no pour: click one to set them in it). Press P for their size and pattern.` );
			return entry;

		},
	} );

	return { embeds, fit, topOf, placementOf, facesOf, addTool };

}

// The rods (from embed below the concrete's top to their nut above it), their nuts and washers, the
// plate on its grout, the sleeves, at y = 0 the concrete's top.
export function buildEmbed( params ) {

	const group = new Group();
	group.name = 'Anchor rods';
	const content = new Group();
	const parts = new Parts();
	const d = rodDiameter( params );
	const spots = rodSpots( params );
	const grout = plateGrouted( params ) ? params.grout : 0;
	const top = params.projection + nutAllowance( d );
	for ( const [ u, v ] of spots ) {

		parts.rod( FORM_PAINT.galv, d / 2, new Vector3( u, - params.embed, - v ), new Vector3( u, top, - v ), 10 );
		// The nut on top, and the heavy hex nut and plate washer on the embedded end.
		parts.rod( FORM_PAINT.hardware, d * 0.85, new Vector3( u, params.projection, - v ), new Vector3( u, params.projection + d, - v ), 6 );
		if ( params.install !== 'post-installed' ) parts.box( FORM_PAINT.hardware, [ d * 3, 0.006, d * 3 ], [ u, - params.embed, - v ] );
		if ( params.sleeveDia > 0 && params.sleeveLength > 0 ) parts.rod( sleeveMaterial, params.sleeveDia / 2, new Vector3( u, - params.sleeveLength, - v ), new Vector3( u, 0.001, - v ), 12 );

	}

	// Bars at each rod: straight, from the concrete's face (less 40 mm cover) in, beside the rod.
	const bar = barOf( params.barSize );
	for ( const [ u, v ] of barSpots( params ) ) parts.rod( FORM_PAINT.rebar ?? FORM_PAINT.hardware, bar.db / 2, new Vector3( u, - 0.04, - v ), new Vector3( u, - 0.04 - params.barLength, - v ), 6 );

	if ( params.plateWidth > 0 && params.plateLength > 0 ) {

		if ( grout > 0 ) parts.box( FORM_PAINT.grout, [ params.plateWidth + 0.1, grout, params.plateLength + 0.1 ], [ 0, 0, 0 ] );
		parts.box( FORM_PAINT.gang, [ params.plateWidth, params.plateThickness, params.plateLength ], [ 0, grout, 0 ] );

	}

	const meshes = parts.build();
	meshes.name = 'embed';
	for ( const mesh of meshes.children ) {

		mesh.name = 'embed';
		mesh.castShadow = mesh.receiveShadow = true;

	}

	useFastRaycast( meshes );
	drawnAfterGround( meshes );
	content.add( meshes );
	group.add( content );
	return group;

}
