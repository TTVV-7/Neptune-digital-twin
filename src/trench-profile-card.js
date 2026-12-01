import './trench-profile.css';
import { isTyping } from './walk.js';
import { fitExaggeration, profileDrawing } from './trench-profile.js';

// The profile card: a trench's profile (trench-profile.js) drawn as an SVG in a card like the
// excavation's section, opened from a trench's (or a manhole's) Profile action. It shows the run the
// trench is in, from manhole to manhole where it's linked, and is drawn again whenever a trench or
// manhole in it changes while it's open. Esc or its close button closes it. No cut-away in the scene:
// the profile runs along a bent path.
//
// runOf( entry ) gives { title, runs } for what's opened (profileDrawing's runs), or null when it
// can't be drawn yet (the ground under it not known).

const SVG = 'http://www.w3.org/2000/svg';
// The drawing's width and padding, px; room for the labels over the top and the chainage under it.
const WIDTH = 576;
const PAD = 24;
const TOP = 34;
const BOTTOM = 40;
// Soil drawn under the lowest floor, px, with the inverts' labels in it.
const UNDER = 26;
// The pipe's paint by material, as trenches.js draws it.
const PIPE_CLASS = { pvc: 'tp-pvc', hdpe: 'tp-hdpe', rcp: 'tp-rcp', custom: 'tp-custom' };

export function setUpProfileCard( { runOf: given } ) {

	// What's drawn for an entry: a trench on its own to begin with, the run through its manholes once
	// they're set up (setRunOf: runOf( entry, alone ), alone the trench-on-its-own one).
	let runOf = given;

	let shown = null;
	const card = document.createElement( 'section' );
	card.className = 'profile-card';
	card.hidden = true;
	card.setAttribute( 'aria-label', 'Trench profile' );
	card.innerHTML = `
		<header>
			<div class="title"></div>
			<button type="button" class="close" title="Close the profile (Esc)" aria-label="Close the profile">✕</button>
		</header>
		<p class="where"></p>
		<div class="drawing"></div>
		<div class="legend"></div>
		<p class="planning">A planning aid, not a design: the levels and cover are the trench's own, checked against the ground as it was, not designed.</p>`;
	document.body.append( card );
	card.querySelector( '.close' ).addEventListener( 'click', () => close() );
	window.addEventListener( 'keydown', e => {

		if ( ! shown || e.code !== 'Escape' || isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey ) return;
		e.preventDefault();
		e.stopImmediatePropagation();
		close();

	}, true );

	function open( entry ) {

		shown = { entry, entries: new Set( [ entry ] ) };
		card.hidden = false;
		render();

	}

	function close() {

		shown = null;
		card.hidden = true;

	}

	// Drawn again if what changed is in the run shown.
	function refresh( entry ) {

		if ( shown && ( shown.entries.has( entry ) || entry === shown.entry ) ) render();

	}

	function render() {

		const run = runOf( shown.entry, given );
		if ( ! run ) {

			card.querySelector( '.title' ).textContent = 'Profile';
			card.querySelector( '.where' ).textContent = 'Working out the ground along it…';
			card.querySelector( '.drawing' ).innerHTML = '';
			return;

		}

		shown.entries = new Set( [ shown.entry, ...run.entries ?? [] ] );
		const first = profileDrawing( run.runs );
		const exaggeration = fitExaggeration( first.box, WIDTH - 2 * PAD );
		const drawing = exaggeration === first.exaggeration ? first : profileDrawing( run.runs, { exaggeration } );
		card.querySelector( '.title' ).textContent = run.title;
		card.querySelector( '.where' ).textContent = run.where ?? '';
		card.querySelector( '.drawing' ).innerHTML = profileSvg( drawing, run.runs );
		card.querySelector( '.legend' ).innerHTML = LEGEND.map( ( [ kind, text ] ) => `<span><svg width="24" height="12" class="profile-svg" aria-hidden="true">${ swatch( kind ) }</svg>${ text }</span>` ).join( '' );

	}

	return {
		open,
		close,
		refresh,
		card,
		isOpen: entry => !! shown && ( entry === undefined || shown.entries.has( entry ) ),
		setRunOf: fn => {

			runOf = fn;

		},
	};

}

// The profile as an SVG: the soil hatched under the ground, the trench's cut pale, the bedding and
// the pipe in their materials, the least cover wanted dashed over the pipe, the manholes in concrete,
// then the labels and the chainage. Each label carries its id and value, for the tests.
function profileSvg( drawing, runs ) {

	const { box, exaggeration } = drawing;
	const k = ( WIDTH - 2 * PAD ) / Math.max( 1, box.s1 - box.s0 );
	const ky = k * exaggeration;
	const height = Math.round( TOP + ( box.y1 - box.y0 ) * ky + UNDER + BOTTOM );
	const map = ( s, y ) => [ PAD + ( s - box.s0 ) * k, TOP + ( box.y1 - y ) * ky ];
	const path = ( points, close = false ) => points.map( ( p, i ) => {

		const [ x, y ] = map( ...p );
		return `${ i ? 'L' : 'M' }${ x.toFixed( 1 ) } ${ y.toFixed( 1 ) }`;

	} ).join( '' ) + ( close ? 'Z' : '' );
	const bottom = box.y0 - UNDER / ky;
	const parts = [ `<svg xmlns="${ SVG }" class="profile-svg" width="${ WIDTH }" height="${ height }" viewBox="0 0 ${ WIDTH } ${ height }" role="img" aria-label="Trench profile" data-exaggeration="${ exaggeration }">` ];
	parts.push( '<defs><pattern id="tp-soil" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><rect width="8" height="8" class="tp-soil-ground"/><line x1="0" y1="0" x2="0" y2="8" class="tp-soil-hatch"/></pattern></defs>' );
	// The ground, down to the bottom of the box.
	const ground = drawing.ground[ 0 ];
	parts.push( `<path class="tp-soil" d="${ path( [ [ box.s0, ground[ 0 ][ 1 ] ], ...ground, [ box.s1, ground[ ground.length - 1 ][ 1 ] ], [ box.s1, bottom ], [ box.s0, bottom ] ], true ) }"/>` );
	for ( const cut of drawing.cut ) parts.push( `<path class="tp-cut" d="${ path( cut, true ) }"/>` );
	// The shoring: each box or bay outlined from its floor to its top (red where the pipe doesn't fit
	// under it).
	for ( const band of drawing.shoring ) parts.push( `<path class="tp-shoring tp-shoring-${ band.kind }${ band.clear ? '' : ' tp-short' }" data-run="${ band.run }" d="${ path( [ [ band.s0, band.bottom ], [ band.s1, band.bottom ], [ band.s1, band.top ], [ band.s0, band.top ] ], true ) }"/>` );
	// The bedding (floor to invert) and the pipe (invert to crown), trench by trench, stopped at the
	// walls of the structures at its ends.
	let offset = 0;
	for ( const [ i, run ] of runs.entries() ) {

		const length = run.geom.path.length;
		const s0 = offset + ( run.start ? run.start.width / 2 : 0 ), s1 = offset + length - ( run.end ? run.end.width / 2 : 0 );
		const clip = line => {

			const at = s => {

				for ( let j = 1; j < line.length; j ++ ) if ( s <= line[ j ][ 0 ] + 1e-9 ) {

					const [ a, b ] = [ line[ j - 1 ], line[ j ] ];
					return a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * ( b[ 0 ] > a[ 0 ] ? ( s - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] ) : 0 );

				}

				return line[ line.length - 1 ][ 1 ];

			};
			return [ [ s0, at( s0 ) ], ...line.filter( p => p[ 0 ] > s0 && p[ 0 ] < s1 ), [ s1, at( s1 ) ] ];

		};
		const [ floor, invert, crown ] = [ drawing.floor[ i ], drawing.invert[ i ], drawing.crown[ i ] ].map( clip );
		if ( run.params.bedding > 0 ) parts.push( `<path class="tp-bedding" d="${ path( [ ...floor, ...invert.slice().reverse() ], true ) }"/>` );
		const paint = run.params.carries === 'duct' ? 'tp-duct' : PIPE_CLASS[ run.params.material ] ?? 'tp-custom';
		parts.push( `<path class="tp-pipe ${ paint }" data-run="${ i }" d="${ path( [ ...invert, ...crown.slice().reverse() ], true ) }"/>` );
		parts.push( `<path class="tp-line tp-floor" d="${ path( floor ) }"/>` );
		offset += length;

	}

	for ( const cover of drawing.cover ) parts.push( `<path class="tp-line tp-cover" d="${ path( cover ) }"/>` );
	// The lowest spreader, cylinder or strut over the pipe, dashed.
	for ( const lowest of drawing.lowest ) parts.push( `<path class="tp-line tp-lowest${ lowest.clear ? '' : ' tp-short' }" data-run="${ lowest.run }" d="${ path( lowest.points ) }"/>` );
	parts.push( `<path class="tp-line tp-ground" d="${ path( ground ) }"/>` );
	// The structures: rim to bottom, their width to scale, the channel at the invert.
	for ( const st of drawing.structures ) {

		const [ x0, y0 ] = map( st.s - st.width / 2, st.rim ), [ x1, y1 ] = map( st.s + st.width / 2, st.bottom );
		parts.push( `<g class="tp-structure" data-label="${ escape( st.label ) }"><rect x="${ x0.toFixed( 1 ) }" y="${ y0.toFixed( 1 ) }" width="${ Math.max( 2, x1 - x0 ).toFixed( 1 ) }" height="${ Math.max( 2, y1 - y0 ).toFixed( 1 ) }"/><path class="tp-line tp-invert" d="${ path( [ [ st.s - st.width / 2, st.invert ], [ st.s + st.width / 2, st.invert ] ] ) }"/></g>` );

	}

	// The chainage under it all.
	const tickY = height - BOTTOM + 4;
	for ( const tick of drawing.ticks ) {

		const [ x ] = map( tick.s, 0 );
		parts.push( `<g class="tp-tick"><path d="M${ x.toFixed( 1 ) } ${ tickY - 4 }V${ tickY + 2 }"/><text x="${ x.toFixed( 1 ) }" y="${ tickY + 13 }" text-anchor="middle">${ tick.text }</text></g>` );

	}

	parts.push( `<path class="tp-axis" d="M${ PAD } ${ tickY - 4 }H${ WIDTH - PAD }"/>` );
	// The labels: the inverts under the floor at the pipe's ends, the grade over its middle, the
	// structures over their rims, the ground's levels at the ends.
	const beddings = runs.map( run => run.params.bedding );
	const offsets = { invert: 10, grade: - 10, structure: - 12, ground: - 9, drop: - 9, cover: 0, 'cover-low': 0, shoring: - 22, 'shoring-short': - 22 };
	const below = label => label.kind === 'invert' ? beddings[ Number( label.id.split( '-' ).pop() ) ] ?? 0 : 0;
	// A structure's label that would run into the one before it goes a line higher.
	let lastStructure = null;
	for ( const label of drawing.labels ) {

		const [ x, y0 ] = map( label.s, label.y - below( label ) );
		let y = y0;
		if ( label.kind === 'structure' ) {

			const w = label.text.length * 6.2;
			const [ a, b ] = label.align === 'start' ? [ x, x + w ] : label.align === 'end' ? [ x - w, x ] : [ x - w / 2, x + w / 2 ];
			const raised = lastStructure && a < lastStructure.b + 6 && ! lastStructure.raised;
			if ( raised ) y -= 12;
			lastStructure = { b, raised };

		}

		const nudge = label.align === 'start' ? 3 : label.align === 'end' ? - 3 : 0;
		const value = label.value === undefined ? '' : ` data-value="${ label.value }"`;
		parts.push( `<text class="tp-label tp-${ label.kind }" data-id="${ label.id }"${ value } x="${ ( x + nudge ).toFixed( 1 ) }" y="${ ( y + ( offsets[ label.kind ] ?? 0 ) ).toFixed( 1 ) }" text-anchor="${ label.align }" dominant-baseline="middle">${ escape( label.text ) }</text>` );

	}

	parts.push( `<text class="tp-scale" x="${ WIDTH - PAD }" y="${ height - 3 }" text-anchor="end">vertical ×${ exaggeration } · chainage m</text>` );
	parts.push( '</svg>' );
	return parts.join( '' );

}

const LEGEND = [
	[ 'ground', 'the ground before digging' ],
	[ 'cut', 'the trench' ],
	[ 'bedding', 'bedding' ],
	[ 'pipe', 'pipe or duct bank' ],
	[ 'cover', 'least cover wanted' ],
	[ 'shoring', 'shoring, and its lowest spreader or strut' ],
];
function swatch( kind ) {

	if ( kind === 'ground' ) return '<path class="tp-line tp-ground" d="M1 6H23"/>';
	if ( kind === 'cover' ) return '<path class="tp-line tp-cover" d="M1 6H23"/>';
	if ( kind === 'shoring' ) return '<path class="tp-shoring tp-shoring-box" d="M2 1H22V11H2Z"/><path class="tp-line tp-lowest" d="M2 8H22"/>';
	return `<path class="${ kind === 'pipe' ? 'tp-pipe tp-pvc' : `tp-${ kind }` }" d="M2 2H22V10H2Z"/>`;

}

function escape( text ) {

	return String( text ).replace( /[&<>"]/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } )[ c ] );

}
