import './transform-tool.css';
import { getKind, kindParams } from './kinds.js';
import { enuToLocal } from './geo.js';
import { clipboardOf, pastedConfigs } from './clipboard.js';
import { withFollowers } from './follow.js';
import { parseTyped } from './lift.js';
import { isTyping } from './walk.js';
import { arrayPitch, linearArray, mirrorEdges, mirrorOwnPoints, mirrorPlacement, offsetOutline, polarTurns, rotatePlacement, turnBetween, typedHeading, typedMove } from './precision.js';
import { feetInches, getUnits, isImperial, lengthKey, lengthUnit, onUnits, parseLength } from './units.js';

// The edit tools, as CAD has them (the Precise button on the selection toolbar): for what's
// selected,
// - Move: pick a base point, then where it goes (both snap: corners, middles, sides), or type how
//   far ("3.5" the way the pointer is from the base, "@2,1.5" east and north).
// - Copy: the same, leaving the original; again and again from the same base until Enter or Esc.
// - Rotate: pick the point to turn it about, then a point the way it points now, then where to turn
//   it to (or type the angle, degrees clockwise; minus for anticlockwise). Shift: 15° steps.
// - Mirror: pick two points of the line to mirror it in. Kept, the original stays (a mirrored copy).
//   An outline (a pour, a pit, an area) is mirrored point by point; a library model is turned to
//   match, its own left and right not swapped.
// - Array: copies in a row (how many, how far apart, which way; apart starts at the selection's own
//   size that way and a small gap, until it's typed) or round a point (how many, over
//   what angle, about a point picked).
// - Offset: an outline moved out (or in) by a distance all round, in place or as a copy.
// Each is one step to undo. Esc stops, putting back anything moved for the preview.
//
// sidebar: the library sidebar (its selection, steps and new items); snaps: snap-view.js.

const ICON = '<path d="M12 3v18M3 12h18"/><path d="M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>';
const OPS = {
	move: { name: 'Move', title: 'Move from one point to another (both snap), or type how far' },
	copy: { name: 'Copy', title: 'Copy from one point to another, again and again (Enter or Esc to stop)' },
	rotate: { name: 'Rotate', title: 'Turn about a point you pick, to a point or a typed angle' },
	mirror: { name: 'Mirror', title: 'Mirror in a line through two points you pick' },
	array: { name: 'Array', title: 'Copies in a row, or round a point' },
	offset: { name: 'Offset', title: 'Move an outline out or in by a distance all round' },
};
const SVG = 'http://www.w3.org/2000/svg';

export function setUpTransformTool( { camera, canvas, models, sidebar, snaps, toast = () => {} } ) {

	// The operation under way: { op, entries, before, step, points: [ [ e, n ] ], typed, cursor }.
	let active = null;

	// --- the toolbar button and its menu --------------------------------------------------------

	const menu = document.createElement( 'div' );
	menu.className = 'transform-menu';
	menu.hidden = true;
	menu.setAttribute( 'role', 'menu' );
	for ( const [ op, { name, title } ] of Object.entries( OPS ) ) {

		const item = document.createElement( 'button' );
		item.type = 'button';
		item.dataset.op = op;
		item.textContent = name;
		item.title = title;
		item.setAttribute( 'role', 'menuitem' );
		item.addEventListener( 'click', () => {

			menu.hidden = true;
			start( op );

		} );
		menu.append( item );

	}

	document.body.append( menu );
	// Others' entries (solids.js: Join, Cut...): { op, name, title, shown( entries ), run( entries ) }.
	const extras = [];
	function addMenuItem( { op, name, title, shown = () => true, run } ) {

		const item = document.createElement( 'button' );
		item.type = 'button';
		item.dataset.op = op;
		item.textContent = name;
		item.title = title;
		item.setAttribute( 'role', 'menuitem' );
		item.addEventListener( 'click', () => {

			menu.hidden = true;
			run( entriesNow() );

		} );
		menu.append( item );
		extras.push( { item, shown } );

	}
	document.addEventListener( 'pointerdown', e => {

		if ( ! menu.hidden && ! menu.contains( e.target ) && ! e.target.closest?.( '.precise' ) ) menu.hidden = true;

	}, true );

	const button = sidebar.toolbar.addButton( {
		name: 'precise',
		text: 'Precise',
		title: 'Move, copy, rotate or mirror by points, arrays and offset, exactly',
		icon: ICON,
		shown: entry => ! entry.locked && ! entry.placing,
		groups: true,
		run: () => {

			const rect = button.getBoundingClientRect();
			menu.style.left = `${ Math.round( rect.left ) }px`;
			menu.style.top = `${ Math.round( rect.bottom + 6 ) }px`;
			const offsetable = entriesNow().length === 1 && canOffset( entriesNow()[ 0 ] );
			menu.querySelector( '[data-op="offset"]' ).hidden = ! offsetable;
			for ( const extra of extras ) extra.item.hidden = ! extra.shown( entriesNow() );
			menu.hidden = ! menu.hidden;

		},
	} );

	// What's selected and not locked.
	function entriesNow() {

		return sidebar.getSelection().filter( e => ! e.locked && ! e.placing );

	}

	// --- the card -------------------------------------------------------------------------------

	const card = document.createElement( 'section' );
	card.className = 'transform-card';
	card.hidden = true;
	card.innerHTML = `
		<header><span class="title"></span><button type="button" class="close" title="Stop (Esc)" aria-label="Close">×</button></header>
		<p class="hint"></p>
		<label class="keep-original"><input type="checkbox" name="keep"> <span>Keep the original</span></label>
		<form class="array-form" hidden>
			<div class="ways" role="radiogroup">
				<label><input type="radio" name="way" value="row" checked> In a row</label>
				<label><input type="radio" name="way" value="round"> Round a point</label>
			</div>
			<label>Copies <input name="count" inputmode="numeric" value="3"></label>
			<label class="row">Apart <input name="spacing" inputmode="decimal" value="2"> <span class="unit">m</span></label>
			<label class="row">Which way <select name="dir">
				<option value="east">East</option><option value="north">North</option>
				<option value="front">Its front</option><option value="right">Its right</option>
				<option value="angle">Bearing…</option></select></label>
			<label class="row bearing" hidden>Bearing <input name="bearing" inputmode="decimal" value="0"> °</label>
			<label class="round" hidden>Over <input name="angle" inputmode="decimal" value="360"> °</label>
			<button type="submit">Make them</button>
		</form>
		<form class="offset-form" hidden>
			<label>Out by <input name="distance" inputmode="decimal" value="0.3"> m <small>(minus: in)</small></label>
			<label><input type="checkbox" name="copy"> As a copy</label>
			<button type="submit">Offset</button>
		</form>
		<p class="typed" hidden></p>`;
	document.body.append( card );
	const title = card.querySelector( '.title' );
	const hint = card.querySelector( '.hint' );
	const typedLine = card.querySelector( '.typed' );
	const keepBox = card.querySelector( '.keep-original' );
	const keepInput = keepBox.querySelector( 'input' );
	const arrayForm = card.querySelector( '.array-form' );
	const offsetForm = card.querySelector( '.offset-form' );
	card.querySelector( '.close' ).addEventListener( 'click', () => stop() );
	// Typing in its boxes isn't a key for the scene.
	for ( const type of [ 'keydown', 'keyup' ] ) card.addEventListener( type, e => {

		if ( e.target.matches( 'input, select' ) && e.key !== 'Escape' ) e.stopPropagation();

	} );
	arrayForm.addEventListener( 'change', () => showArrayFields() );
	arrayForm.addEventListener( 'input', e => {

		// A typed spacing stays; emptied, it's worked out again (once out of the box).
		if ( e.target.name === 'spacing' ) spacingTyped = e.target.value.trim() !== '';
		else if ( e.target.name === 'bearing' ) fillSpacing();

	} );
	arrayForm.addEventListener( 'submit', e => {

		e.preventDefault();
		arraySubmit();

	} );
	offsetForm.addEventListener( 'submit', e => {

		e.preventDefault();
		offsetSubmit();

	} );

	// Guides on the ground: from the base to the pointer, the mirror line, the turn's arms.
	const layer = document.createElementNS( SVG, 'svg' );
	layer.classList.add( 'transform-guides' );
	layer.setAttribute( 'aria-hidden', 'true' );
	document.body.append( layer );

	// --- starting and stopping ------------------------------------------------------------------

	function start( op ) {

		stop();
		// What follows them (rods in a pour, columns on a footing) goes with them: mirrored, it's
		// mirrored too, not left where it stood in its leader's frame.
		const entries = op === 'offset' ? entriesNow() : withFollowers( entriesNow(), models.entries.filter( e => ! e.placing ) ).map( ( { item } ) => item ).filter( e => ! e.locked );
		if ( ! entries.length ) {

			toast( 'Select something first' );
			return false;

		}

		const why = op === 'mirror' ? entries.map( cantMirror ).find( Boolean ) : null;
		if ( why ) {

			toast( why );
			return false;

		}

		if ( op === 'offset' && ( entries.length !== 1 || ! canOffset( entries[ 0 ] ) ) ) {

			toast( 'Offset is for one outline: a pour, a pit, an area or a rectangle' );
			return false;

		}

		active = { op, entries, before: entries.map( e => sidebar.stateOf( e ) ), step: 0, points: [], typed: '', cursor: null, copies: 0 };
		title.textContent = OPS[ op ].name;
		keepBox.hidden = op !== 'mirror';
		keepInput.checked = false;
		arrayForm.hidden = op !== 'array';
		offsetForm.hidden = op !== 'offset';
		if ( op === 'array' ) {

			spacingTyped = false;
			showArrayFields();

		}

		card.hidden = false;
		document.body.classList.add( 'transforming' );
		say();
		return true;

	}

	// Stop, putting back what was moved for the preview (`keep`: it stays, as finished).
	function stop( keep = false ) {

		if ( ! active ) return;
		if ( ! keep ) putBack();
		active = null;
		card.hidden = true;
		typedLine.hidden = true;
		layer.replaceChildren();
		snaps.clear();
		document.body.classList.remove( 'transforming' );

	}

	function putBack() {

		active.entries.forEach( ( entry, i ) => {

			if ( ! models.entries.includes( entry ) ) return;
			const { east, north, heading } = active.before[ i ];
			Object.assign( entry.state, { east, north, heading } );
			models.apply( entry );

		} );

	}

	// --- what's said on the card ---------------------------------------------------------------

	function say() {

		if ( ! active ) return;
		const { op, step } = active;
		const words = {
			move: [ 'Pick the base point (it snaps).', 'Pick where it goes, or type how far ("3.5" toward the pointer, "@2,1.5" east and north) and Enter.' ],
			copy: [ 'Pick the base point (it snaps).', `Pick where a copy goes, or type how far, Enter. Again for more; Esc when done.${ active.copies ? ` ${ active.copies } made.` : '' }` ],
			rotate: [ 'Pick the point to turn it about.', 'Pick a point the way it points now, or type the angle (° clockwise, minus for anticlockwise), Enter.', 'Pick where that turns to (Shift: 15° steps), or type the angle, Enter.' ],
			mirror: [ 'Pick the first point of the line to mirror it in.', 'Pick the second point of the line.' ],
			array: arrayWay() === 'round' ? [ 'Set how many and over what angle, then Make them and pick the point to go round.', 'Pick the point to go round.' ] : [ 'Set how many, how far apart and which way, then Make them.' ],
			offset: [ 'How far out (minus: in), then Offset.' ],
		}[ op ];
		hint.textContent = words[ Math.min( step, words.length - 1 ) ];
		typedLine.hidden = ! active.typed;
		typedLine.textContent = active.typed ? `Typed: ${ active.typed }  (Enter)` : '';

	}

	// --- picking points --------------------------------------------------------------------------

	function pickAt( e ) {

		const last = active.points.at( - 1 );
		// Once the base is picked, what's moving isn't snapped to (it's under the pointer).
		const { op, step } = active;
		const moving = ( ( op === 'move' || op === 'copy' || op === 'mirror' ) && step >= 1 ) || ( op === 'rotate' && step === 2 );
		const skip = moving ? active.entries : null;
		const snapped = snaps.snap( e, { ...( last ? { from: { east: last[ 0 ], north: last[ 1 ] } } : {} ), skip } );
		const at = snapped ?? snaps.pointAt( e.clientX, e.clientY );
		return at ? { at: [ at.east, at.north ], up: at.up ?? 0, snapped: !! snapped } : null;

	}

	const picking = () => active && ( [ 'move', 'copy', 'rotate', 'mirror' ].includes( active.op ) || ( active.op === 'array' && active.step === 1 ) );
	const onCanvas = e => e.target === canvas;

	window.addEventListener( 'pointerdown', e => {

		if ( ! picking() || ! onCanvas( e ) || e.button !== 0 ) return;
		e.preventDefault();
		e.stopImmediatePropagation();
		const pick = pickAt( e );
		if ( pick ) press( pick, e );

	}, true );
	// The press is the tool's: its click and its let-go aren't the scene's (a select, a pan's end).
	for ( const type of [ 'pointerup', 'click' ] ) window.addEventListener( type, e => {

		if ( ( picking() || active?.swallow ) && onCanvas( e ) ) {

			e.stopImmediatePropagation();
			if ( type === 'click' && active ) active.swallow = false;

		}

	}, true );
	window.addEventListener( 'pointermove', e => {

		if ( ! picking() || ! onCanvas( e ) ) return;
		const pick = pickAt( e );
		if ( ! pick ) return;
		active.cursor = pick;
		if ( ! active.typed ) preview( pick.at, e.shiftKey );
		drawGuides();

	}, true );

	window.addEventListener( 'keydown', e => {

		if ( ! active || isTyping( e ) || e.target.closest?.( '.transform-card' ) ) return;
		if ( e.key === 'Escape' ) {

			e.preventDefault();
			e.stopImmediatePropagation();
			stop();
			return;

		}

		if ( e.key === 'Enter' ) {

			e.preventDefault();
			e.stopImmediatePropagation();
			if ( active.typed ) typedEnter();
			else if ( active.op === 'copy' ) stop();
			return;

		}

		if ( ! picking() || active.step === 0 ) return;
		let typed = active.typed;
		if ( e.key === 'Backspace' ) typed = typed.slice( 0, - 1 );
		else if ( lengthKey( e.key, typed ) ) typed += e.key;
		else return;
		e.preventDefault();
		e.stopImmediatePropagation();
		active.typed = typed;
		const fn = typedTransform();
		if ( fn ) previewWith( fn );
		say();

	}, true );

	function press( pick ) {

		const { op } = active;
		active.points[ active.step ] = pick.at;
		if ( op === 'move' || op === 'copy' ) {

			if ( active.step === 0 ) {

				active.step = 1;
				say();
				return;

			}

			finish( byMove( [ pick.at[ 0 ] - active.points[ 0 ][ 0 ], pick.at[ 1 ] - active.points[ 0 ][ 1 ] ] ) );
			return;

		}

		if ( op === 'rotate' ) {

			if ( active.step < 2 ) {

				active.step ++;
				say();
				return;

			}

			finish( byTurn( rotateAngle( pick.at, false ) ) );
			return;

		}

		if ( op === 'mirror' ) {

			if ( active.step === 0 ) {

				active.step = 1;
				say();
				return;

			}

			const [ a ] = active.points;
			if ( Math.hypot( pick.at[ 0 ] - a[ 0 ], pick.at[ 1 ] - a[ 1 ] ) < 1e-3 ) return;
			finish( byMirror( a, pick.at ) );
			return;

		}

		if ( op === 'array' && active.step === 1 ) makeArray( pick.at );

	}

	// The angle a rotate's pointer gives: from the way pivot -> reference to pivot -> pointer.
	function rotateAngle( at, shift ) {

		const [ pivot, ref ] = active.points;
		const angle = turnBetween( pivot, ref, at );
		return shift ? Math.round( angle / 15 ) * 15 : angle;

	}

	// --- transforms: placement -> placement ([ fn, params-fn, label ]) ---------------------------

	const byMove = ( [ de, dn ] ) => ( { place: p => ( { east: mm( p.east + de ), north: mm( p.north + dn ), heading: p.heading } ), label: 'move' } );
	const byTurn = degrees => ( { place: p => rotatePlacement( p, active.points[ 0 ], degrees ), label: 'rotate' } );
	const byMirror = ( a, b ) => ( { place: p => mirrorPlacement( p, a, b ), params: mirrorParams, label: 'mirror' } );

	function typedTransform() {

		const { op, typed, points, cursor } = active;
		if ( ! typed ) return null;
		if ( op === 'move' || op === 'copy' ) {

			const way = cursor ? [ cursor.at[ 0 ] - points[ 0 ][ 0 ], cursor.at[ 1 ] - points[ 0 ][ 1 ] ] : [ 1, 0 ];
			const delta = typedMove( typed, way, parseTyped );
			return delta && byMove( delta );

		}

		if ( op === 'rotate' && active.step >= 1 ) {

			const t = typed.trim();
			const degrees = /^[+-]/.test( t ) ? typedHeading( t, 0 ) : typedHeading( t, 0 );
			if ( ! Number.isFinite( degrees ) ) return null;
			// "-30" is 330 as a heading: as a turn it's -30.
			const turn = t.startsWith( '-' ) ? degrees - 360 : degrees;
			return byTurn( turn );

		}

		return null;

	}

	function typedEnter() {

		const fn = typedTransform();
		if ( ! fn ) return;
		finish( fn );

	}

	// The selection shown where the pointer would put it.
	function preview( at, shift ) {

		const { op, step, points } = active;
		if ( ( op === 'move' || op === 'copy' ) && step === 1 ) previewWith( byMove( [ at[ 0 ] - points[ 0 ][ 0 ], at[ 1 ] - points[ 0 ][ 1 ] ] ) );
		else if ( op === 'rotate' && step === 2 ) previewWith( byTurn( rotateAngle( at, shift ) ) );
		else if ( op === 'mirror' && step === 1 && Math.hypot( at[ 0 ] - points[ 0 ][ 0 ], at[ 1 ] - points[ 0 ][ 1 ] ) > 1e-3 ) previewWith( byMirror( points[ 0 ], at ) );

	}

	function previewWith( { place } ) {

		active.entries.forEach( ( entry, i ) => {

			if ( ! models.entries.includes( entry ) ) return;
			const p = place( active.before[ i ] );
			Object.assign( entry.state, { east: p.east, north: p.north, heading: p.heading } );
			models.apply( entry );

		} );

	}

	// Done: the selection moved (one step), or copies made (copy, mirror kept).
	async function finish( transform ) {

		const { op, entries, before } = active;
		const copying = op === 'copy' || ( op === 'mirror' && keepInput.checked );
		active.typed = '';
		if ( copying ) {

			putBack();
			const placed = await placeCopies( entries, [ transform ], op === 'copy' ? 'copy' : 'mirror' );
			if ( op === 'copy' && active ) {

				active.copies += placed.length ? 1 : 0;
				// The selection went to the copies: the next copy is of the same originals.
				say();
				return;

			}

			stop( true );
			return;

		}

		entries.forEach( ( entry, i ) => {

			if ( ! models.entries.includes( entry ) ) return;
			const p = transform.place( before[ i ] );
			Object.assign( entry.state, { east: p.east, north: p.north, heading: p.heading } );
			const params = transform.params?.( entry.kind, entry.params );
			if ( params ) models.setParams( entry, params );
			else models.apply( entry );

		} );
		sidebar.recordTransform( `${ transform.label } ${ entries.length === 1 ? entries[ 0 ].state.name : `${ entries.length } items` }`, entries, before );
		if ( op === 'mirror' && entries.some( e => ! mirrorable( e ) ) ) toast( 'Library models are turned to match: their own left and right aren\'t swapped' );
		active.swallow = true;
		stop( true );

	}

	// Copies of `entries` (and what follows them), one set per transform, as one step.
	async function placeCopies( entries, transforms, verb ) {

		const data = clipboardOf( entries, models );
		const configs = [];
		for ( const transform of transforms ) {

			// Each where it is now (new ids, followers linked to their copies), then transformed.
			const middle = { east: 0, north: 0 };
			const items = data.items.map( item => ( { ...item, east: item.config.east, north: item.config.north } ) );
			pastedConfigs( items, middle ).forEach( ( config, i ) => {

				const p = transform.place( { east: config.east, north: config.north, heading: config.heading ?? 0 } );
				const params = transform.params?.( config.kind, config.params );
				// Copied where it is, at the height it's at (a paste elsewhere sits it on the ground).
				const up = items[ i ].config.up ?? null;
				configs.push( { ...config, east: p.east, north: p.north, heading: p.heading, up, ...( params ? { params } : {} ) } );

			} );

		}

		return sidebar.placeConfigs( configs, verb );

	}

	// --- mirroring an outline ------------------------------------------------------------------

	function pointsResize( kind, params ) {

		const resize = getKind( kind )?.resize;
		if ( ! resize?.points || ! resize.withPoints ) return null;
		const shape = typeof resize.shape === 'function' ? resize.shape( params ) : resize.shape;
		return shape === 'points' ? resize : null;

	}

	function mirrorParams( kind, params ) {

		const resize = kind && params ? pointsResize( kind, params ) : null;
		if ( ! resize ) return null;
		const points = resize.points( params );
		const closed = typeof resize.closed === 'function' ? !! resize.closed( params ) : resize.closed === true;
		const next = resize.withPoints( params, mirrorOwnPoints( points, closed ), { moved: - 1 } );
		if ( ! closed ) return kindParams( getKind( kind ), next );
		// What's said edge by edge (a pit's cut, edge by edge) goes with its edge, now the other way
		// round: edge i is the old edge n - 2 - i (the closing edge stays the closing edge).
		if ( Array.isArray( next.edges ) && next.edges.length === points.length ) next.edges = mirrorEdges( next.edges );
		return kindParams( getKind( kind ), next );

	}

	const mirrorable = entry => !! entry.kind;

	// Why `entry` can't be mirrored (its faces are numbered for what's cast against them, set on
	// them or bulkheads; its outline is stepped), or null.
	function cantMirror( entry ) {

		const p = entry.params ?? {};
		const resize = entry.kind && pointsResize( entry.kind, p );
		if ( resize && resize.withPoints( p, mirrorOwnPoints( resize.points( p ) ), { moved: - 1 } ) === p ) return `${ entry.state.name }'s outline can't be changed point by point`;
		const faces = [ p.against?.length && 'cast against', p.bulkheads?.length && 'bulkheads', p.dowels?.some?.( d => /face/i.test( JSON.stringify( d ) ) ) && 'dowels in a face' ].filter( Boolean );
		const onFace = models.entries.some( other => other !== entry && entry.id && other.params?.on === entry.id && Number.isFinite( other.params?.face ) );
		if ( onFace ) faces.push( 'rods set in a face' );
		return faces.length ? `${ entry.state.name } has faces numbered for ${ faces.join( ', ' ) }: mirrored they'd be on the wrong faces. Rotate it, or draw the mirror image` : null;

	}

	// --- arrays ----------------------------------------------------------------------------------

	// Whether the spacing in the box is the person's own (kept whichever way the row goes).
	let spacingTyped = false;
	let spacingUnits = getUnits();

	const shownLength = metres => isImperial() ? feetInches( metres ) : String( mm( metres ) );

	// The spacing box: the selection's own size the way the row goes and a small gap, in whole inches
	// in feet and inches (2 m for what has no size that way).
	function fillSpacing() {

		if ( spacingTyped || ! active ) return;
		const bearing = arrayBearing();
		if ( ! Number.isFinite( bearing ) ) return;
		const input = arrayForm.elements.spacing;
		input.value = shownLength( arrayPitch( planPoints( active.entries ), bearing, isImperial() ? 0.0254 : 0.05 ) ?? 2 );
		input.classList.remove( 'refused' );

	}

	// The points round what's selected, on plan ([ [ e, n ] ]): the shapes the snaps go by.
	function planPoints( entries ) {

		const own = new Set( entries );
		const { footprints, polylines, circles, spots } = snaps.shapes();
		const out = [];
		for ( const f of footprints ) if ( own.has( f.ref ) ) out.push( ...f.corners );
		for ( const line of polylines ) if ( own.has( line.ref ) ) for ( const p of line.points ) out.push( p );
		for ( const spot of spots ) if ( own.has( spot.ref ) ) out.push( spot.at );
		for ( const { ref, centre, radius } of circles ) {

			if ( ! own.has( ref ) ) continue;
			for ( let i = 0; i < 72; i ++ ) out.push( [ centre[ 0 ] + ( radius ?? 0 ) * Math.sin( i * Math.PI / 36 ), centre[ 1 ] + ( radius ?? 0 ) * Math.cos( i * Math.PI / 36 ) ] );

		}

		return out;

	}

	// The units changed: a typed spacing is the same length in the new ones.
	onUnits( () => {

		const input = arrayForm.elements.spacing;
		const typed = parseLength( input.value, spacingUnits );
		spacingUnits = getUnits();
		arrayForm.querySelector( '.unit' ).textContent = lengthUnit();
		if ( spacingTyped && Number.isFinite( typed ) ) input.value = shownLength( typed );
		else fillSpacing();

	} );
	arrayForm.querySelector( '.unit' ).textContent = lengthUnit();

	const arrayWay = () => arrayForm.elements.way.value;

	function showArrayFields() {

		const round = arrayWay() === 'round';
		for ( const el of arrayForm.querySelectorAll( '.row' ) ) el.hidden = round;
		arrayForm.querySelector( '.round' ).hidden = ! round;
		arrayForm.querySelector( '.bearing' ).hidden = round || arrayForm.elements.dir.value !== 'angle';
		fillSpacing();
		say();

	}

	function arraySubmit() {

		if ( ! active || active.op !== 'array' ) return;
		const count = Math.round( Number( arrayForm.elements.count.value ) );
		if ( ! ( count >= 1 && count <= 200 ) ) return refuse( arrayForm.elements.count );
		if ( arrayWay() === 'round' ) {

			const angle = Number( String( arrayForm.elements.angle.value ).replace( ',', '.' ) );
			if ( ! Number.isFinite( angle ) || angle === 0 || Math.abs( angle ) > 360 ) return refuse( arrayForm.elements.angle );
			active.step = 1;
			say();
			return;

		}

		const spacing = parseTyped( arrayForm.elements.spacing.value );
		if ( ! Number.isFinite( spacing ) || spacing === 0 ) return refuse( arrayForm.elements.spacing );
		const bearing = arrayBearing();
		if ( ! Number.isFinite( bearing ) ) return refuse( arrayForm.elements.bearing );
		const r = bearing * Math.PI / 180;
		const moves = linearArray( count, [ Math.sin( r ) * spacing, Math.cos( r ) * spacing ] );
		runArray( moves.map( byMove ) );

	}

	// The way a row goes, as a bearing (degrees from north, clockwise).
	function arrayBearing() {

		const dir = arrayForm.elements.dir.value;
		const heading = active.before[ 0 ].heading;
		if ( dir === 'east' ) return 90;
		if ( dir === 'north' ) return 0;
		if ( dir === 'front' ) return heading;
		if ( dir === 'right' ) return heading + 90;
		return Number( String( arrayForm.elements.bearing.value ).replace( ',', '.' ) );

	}

	function makeArray( centre ) {

		const count = Math.round( Number( arrayForm.elements.count.value ) );
		const angle = Number( String( arrayForm.elements.angle.value ).replace( ',', '.' ) );
		active.points[ 0 ] = centre;
		// Round a point: `count` in all, the original one of them.
		runArray( polarTurns( count + 1, angle ).map( byTurn ) );

	}

	async function runArray( transforms ) {

		const { entries } = active;
		active.swallow = true;
		await placeCopies( entries, transforms, 'array' );
		stop( true );

	}

	// --- offset ----------------------------------------------------------------------------------

	function canOffset( entry ) {

		const kind = getKind( entry.kind );
		const resize = kind?.resize;
		if ( ! resize ) return false;
		if ( pointsResize( entry.kind, entry.params ) && resize.closed ) return true;
		const shape = typeof resize.shape === 'function' ? resize.shape( entry.params ) : resize.shape;
		return shape === 'rect' && Number.isFinite( entry.params?.width ) || shape === 'circle' && !! resize.withRadius;

	}

	// The params of `entry` moved out by d all round, or null if it can't be (it would vanish).
	function offsetParams( entry, d ) {

		const kind = getKind( entry.kind );
		const resize = kind.resize;
		const params = entry.params;
		const points = pointsResize( entry.kind, params );
		if ( points ) {

			const out = offsetOutline( resize.points( params ), d );
			return out && kindParams( kind, resize.withPoints( params, out, { moved: - 1 } ) );

		}

		const shape = typeof resize.shape === 'function' ? resize.shape( params ) : resize.shape;
		if ( shape === 'rect' ) {

			const width = mm( params.width + 2 * d );
			const length = mm( params.length + 2 * d );
			return width > 0 && length > 0 ? kindParams( kind, { ...params, width, length } ) : null;

		}

		const radius = resize.radius( params ) + d;
		return radius > 0 ? kindParams( kind, { ...params, ...resize.withRadius( params, radius ) } ) : null;

	}

	async function offsetSubmit() {

		if ( ! active || active.op !== 'offset' ) return;
		const d = parseTyped( offsetForm.elements.distance.value );
		if ( ! Number.isFinite( d ) || d === 0 ) return refuse( offsetForm.elements.distance );
		const [ entry ] = active.entries;
		const params = offsetParams( entry, d );
		if ( ! params ) return refuse( offsetForm.elements.distance, 'That would make it vanish' );
		if ( offsetForm.elements.copy.checked ) {

			await placeCopies( [ entry ], [ { place: p => p, params: () => params, label: 'offset' } ], 'offset' );
			stop( true );
			return;

		}

		const before = [ sidebar.stateOf( entry ) ];
		models.setParams( entry, params );
		sidebar.recordTransform( `offset ${ entry.state.name }`, [ entry ], before );
		stop( true );

	}

	function refuse( input, why = 'Not a number it can use' ) {

		input.classList.add( 'refused' );
		input.title = why;
		input.addEventListener( 'input', () => input.classList.remove( 'refused' ), { once: true } );
		return false;

	}

	// --- guides --------------------------------------------------------------------------------

	function drawGuides() {

		if ( ! active ) return;
		const rect = canvas.getBoundingClientRect();
		const screen = ( [ e, n ] ) => {

			const v = enuToLocal( e, n, active.cursor?.up ?? 0 ).project( camera );
			return v.z < 1 ? [ rect.left + ( v.x + 1 ) / 2 * rect.width, rect.top + ( 1 - v.y ) / 2 * rect.height ] : null;

		};
		const segment = ( a, b, dashed = true ) => {

			const p = screen( a );
			const q = screen( b );
			if ( ! p || ! q ) return null;
			const line = document.createElementNS( SVG, 'line' );
			line.setAttribute( 'x1', p[ 0 ].toFixed( 1 ) );
			line.setAttribute( 'y1', p[ 1 ].toFixed( 1 ) );
			line.setAttribute( 'x2', q[ 0 ].toFixed( 1 ) );
			line.setAttribute( 'y2', q[ 1 ].toFixed( 1 ) );
			if ( ! dashed ) line.classList.add( 'solid' );
			return line;

		};
		const { points, step, cursor, op } = active;
		const lines = [];
		if ( cursor && step >= 1 && points[ 0 ] ) lines.push( segment( points[ 0 ], cursor.at, op !== 'mirror' ) );
		if ( op === 'rotate' && step === 2 ) lines.push( segment( points[ 0 ], points[ 1 ], false ) );
		layer.replaceChildren( ...lines.filter( Boolean ) );

	}

	const api = {
		start,
		stop,
		addMenuItem,
		get active() {

			return active ? { op: active.op, step: active.step, typed: active.typed, copies: active.copies } : null;

		},
	};
	snaps.keepMarkerWhile?.( () => !! active );
	return api;

}

function mm( v ) {

	return Math.round( v * 1000 ) / 1000 + 0;

}
