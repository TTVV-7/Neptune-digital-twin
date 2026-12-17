import { gridOf, gridText, mtmZone, normaliseSurvey, utmZone } from './survey.js';

// The project's survey grid (survey.js): the Grid button beside the units, a card to pick UTM, MTM
// or a site grid (an origin and a rotation), and the site point's surveyed coordinates (a control
// point), saved with the layout as the `survey` extra. While a grid is set the button reads it,
// a readout beside it gives the pointer's grid coordinates, and Export DXF draws on the grid.
// One step to undo, through the sidebar's history.
//
// { get setting(), get grid(), set( setting ), onChange( fn ) }

const KINDS = [
	[ '', 'None (east and north of the site point)' ],
	[ 'utm', 'UTM' ],
	[ 'mtm', 'MTM (3° zones, Canada)' ],
	[ 'site', 'Site grid (origin and rotation)' ],
];

export function setUpSurvey( { bar, layout, site, snaps = null, canvas = null, getSidebar = () => null, toast = null } ) {

	let setting = null;
	let grid = null;
	const listeners = [];
	const blank = ! site || site.blank || ! Number.isFinite( site.lat ) || ! Number.isFinite( site.lon );

	const button = Object.assign( document.createElement( 'button' ), { type: 'button', id: 'grid-toggle' } );
	button.setAttribute( 'aria-haspopup', 'true' );
	button.setAttribute( 'aria-expanded', 'false' );
	const readout = Object.assign( document.createElement( 'span' ), { id: 'grid-readout', hidden: true } );
	readout.setAttribute( 'aria-live', 'off' );

	const card = Object.assign( document.createElement( 'div' ), { className: 'survey-card', hidden: true } );
	card.innerHTML = `
		<label>Grid <select class="kind">${ KINDS.map( ( [ v, t ] ) => `<option value="${ v }">${ t }</option>` ).join( '' ) }</select></label>
		<label class="zone-row">Zone <input class="zone" type="text" inputmode="numeric" size="4"></label>
		<label class="south-row"><input class="south" type="checkbox"> Southern hemisphere</label>
		<div class="at-row">
			<span class="at-label">Site point is at</span>
			<label>E <input class="at-e" type="text" inputmode="decimal" size="11"></label>
			<label>N <input class="at-n" type="text" inputmode="decimal" size="12"></label>
		</div>
		<label class="rotation-row">Grid north <input class="rotation" type="text" inputmode="decimal" size="6"> ° from true north (clockwise)</label>
		<p class="info"></p>
		<p class="note"></p>`;
	const $ = s => card.querySelector( s );
	const kind = $( '.kind' ), zone = $( '.zone' ), south = $( '.south' ), atE = $( '.at-e' ), atN = $( '.at-n' ), rotation = $( '.rotation' );
	if ( blank ) for ( const option of kind.options ) if ( option.value === 'utm' || option.value === 'mtm' ) option.disabled = true;

	const wrap = Object.assign( document.createElement( 'div' ), { className: 'grid-pair' } );
	wrap.append( button, card );
	bar?.append( wrap, readout );

	function show() {

		const s = setting;
		button.textContent = grid ? grid.short : 'Grid';
		button.title = grid ? `Survey grid: ${ grid.name }. Click to change` : 'Survey grid: none (positions are east and north of the site point). Click to set UTM, MTM or a site grid';
		button.classList.toggle( 'on', !! grid );
		if ( card.contains( document.activeElement ) ) return;
		kind.value = s?.kind ?? '';
		card.dataset.kind = s?.kind ?? '';
		const auto = s?.kind === 'utm' && ! blank ? utmZone( site.lon ) : s?.kind === 'mtm' && ! blank ? mtmZone( site.lon ) : null;
		zone.value = s?.zone ?? '';
		zone.placeholder = auto ? `auto (${ auto })` : 'auto';
		south.checked = !! s?.south;
		atE.value = s?.at ? String( s.at[ 0 ] ) : '';
		atN.value = s?.at ? String( s.at[ 1 ] ) : '';
		atE.placeholder = atN.placeholder = s?.kind === 'site' ? '0' : 'from the map';
		rotation.value = s?.rotation ? String( s.rotation ) : '';
		rotation.placeholder = '0';
		$( '.at-label' ).textContent = s?.kind === 'site' ? 'Site point is at (grid origin offset)' : 'Site point is at (control point, optional)';
		const info = $( '.info' );
		if ( grid ) {

			const lines = [ grid.name, `Site point: ${ gridText( grid.at( 0, 0 ) ) }` ];
			if ( s.kind !== 'site' ) lines.push( `Grid convergence ${ grid.convergence.toFixed( 4 ) }°, scale factor ${ grid.scale.toFixed( 7 ) }` );
			info.textContent = lines.join( '\n' );

		} else info.textContent = s && blank ? 'A blank site has no latitude and longitude: only a site grid works here.' : '';
		$( '.note' ).textContent = s && s.kind !== 'site'
			? ( s.at
				? 'Tied to the control point: the site point is where it was surveyed, the grid\'s directions and scale from the map.'
				: 'From the map (WGS84). NAD83(CSRS) survey coordinates can differ by 1 to 2 m: type the site point\'s surveyed E and N to tie it.' )
			: '';

	}

	function set( value, { save = true, record = true } = {} ) {

		const next = normaliseSurvey( value );
		if ( JSON.stringify( next ) === JSON.stringify( setting ) ) return show();
		const was = setting;
		setting = next;
		grid = gridOf( setting, blank ? null : site );
		show();
		if ( record ) getSidebar()?.history?.push( { label: 'survey grid', undo: () => set( was, { record: false } ), redo: () => set( next, { record: false } ) } );
		if ( save ) layout.changed();
		for ( const fn of listeners ) fn( setting, grid );

	}

	// What the card's fields say now, as a setting (null for none); a toast and null on bad input.
	function typed() {

		const k = kind.value;
		if ( ! k ) return { value: null };
		const number = ( input, words ) => {

			const t = input.value.trim().replace( /[\s,]/g, '' );
			if ( t === '' ) return { empty: true };
			const n = Number( t );
			if ( ! Number.isFinite( n ) ) {

				toast?.( `${ words } is a number` );
				return { bad: true };

			}

			return { n };

		};

		const out = { kind: k };
		if ( k === 'utm' || k === 'mtm' ) {

			const z = number( zone, 'The zone' );
			if ( z.bad ) return null;
			const max = k === 'utm' ? 60 : 17;
			if ( ! z.empty && ( z.n < 1 || z.n > max || ! Number.isInteger( z.n ) ) ) {

				toast?.( `${ k.toUpperCase() } zones are 1 to ${ max }` );
				return null;

			}

			if ( ! z.empty ) out.zone = z.n;
			if ( k === 'utm' && south.checked ) out.south = true;

		}

		const e = number( atE, 'E' ), n = number( atN, 'N' );
		if ( e.bad || n.bad ) return null;
		// One of the pair typed: the other is still to come.
		if ( e.empty !== n.empty ) return { wait: true };

		if ( ! e.empty ) out.at = [ e.n, n.n ];
		if ( k === 'site' ) {

			const r = number( rotation, 'The rotation' );
			if ( r.bad ) return null;
			if ( ! r.empty ) out.rotation = r.n;

		}

		return { value: out };

	}

	function apply() {

		// Bad input: said, and left in the field to put right (Escape puts back what's set).
		const t = typed();
		if ( ! t || t.wait ) return;
		const before = setting;
		set( t.value );
		if ( setting !== before ) toast?.( grid ? `Survey grid: ${ grid.name }` : setting ? 'No grid for that here' : 'No survey grid: positions are east and north of the site point' );

	}

	kind.addEventListener( 'change', () => {

		card.dataset.kind = kind.value;
		// A new kind: what's typed for the last one doesn't carry over (a UTM easting isn't a site grid origin).
		if ( kind.value !== ( setting?.kind ?? '' ) ) for ( const input of [ zone, atE, atN, rotation ] ) input.value = '';
		south.checked = false;
		apply();

	} );
	for ( const input of [ zone, atE, atN, rotation ] ) {

		input.addEventListener( 'change', apply );
		input.addEventListener( 'keydown', e => {

			e.stopPropagation();
			if ( e.key === 'Enter' ) input.blur();
			if ( e.key === 'Escape' ) {

				input.blur();
				show();

			}

		} );

	}

	south.addEventListener( 'change', apply );
	card.addEventListener( 'keydown', e => {

		if ( e.key === 'Escape' ) open( false );

	} );

	function open( on ) {

		card.hidden = ! on;
		button.setAttribute( 'aria-expanded', String( on ) );
		if ( on ) show();

	}

	button.addEventListener( 'click', () => open( card.hidden ) );
	document.addEventListener( 'pointerdown', e => {

		if ( ! card.hidden && ! wrap.contains( e.target ) ) open( false );

	} );

	// The pointer's grid coordinates, once a frame at most, while a grid is set.
	let pending = null;
	canvas?.addEventListener( 'pointermove', e => {

		if ( ! grid || ! snaps?.pointAt ) return;
		const at = [ e.clientX, e.clientY ];
		if ( pending ) {

			pending = at;
			return;

		}

		pending = at;
		requestAnimationFrame( () => {

			const [ x, y ] = pending;
			pending = null;
			const p = grid && snaps.pointAt( x, y );
			readout.hidden = ! p;
			if ( p ) readout.textContent = gridText( grid.at( p.east, p.north ), 3 );

		} );

	} );
	canvas?.addEventListener( 'pointerleave', () => {

		readout.hidden = true;

	} );
	listeners.push( () => {

		if ( ! grid ) readout.hidden = true;

	} );

	layout.registerExtra( 'survey', {
		save: () => setting,
		load: ( data, { merge = false } = {} ) => {

			if ( merge && setting ) return;
			set( data, { save: false, record: false } );

		},
		clear: () => set( null, { save: false, record: false } ),
	} );

	show();
	return {
		get setting() {

			return setting;

		},
		get grid() {

			return grid;

		},
		set: value => set( value ),
		open,
		onChange: fn => listeners.push( fn ),
	};

}
