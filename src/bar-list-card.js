import './concrete.css';
import { isTyping } from './walk.js';
import { barListCsv, lengthText } from './rebar-design.js';

// The bar list card: a pour's bar list (rebar-design.js barList), or every pour's together, as a
// table a rodbuster or a supplier reads: mark, size, how many, length, shape and its legs, mass and
// where they go, then the mass by size and in all. Copy as CSV puts it on the clipboard (to paste
// into a spreadsheet or an order), Download CSV saves it. Opened from a pour's Bar list actions in
// concrete.js, worked out afresh whenever a pour changes while it's open; Esc or its close button
// closes it.
//
// listOf( what ) gives { title, file, rows, totals, code, where } for what's opened ({ entry } or
// { all: true }), or null when it's gone (a pour deleted while its list was open).

export function setUpBarListCard( { listOf, toast = () => {} } ) {

	let shown = null;
	let list = null;
	const card = document.createElement( 'section' );
	card.className = 'bar-list-card';
	card.hidden = true;
	card.setAttribute( 'aria-label', 'Bar list' );
	card.innerHTML = `
		<header>
			<div class="title"></div>
			<button type="button" class="copy" title="Copy the list as CSV, to paste into a spreadsheet">Copy as CSV</button>
			<button type="button" class="download" title="Save the list as a CSV file">Download CSV</button>
			<button type="button" class="close" title="Close the bar list (Esc)" aria-label="Close the bar list">✕</button>
		</header>
		<p class="where"></p>
		<div class="table"></div>
		<p class="planning">A planning aid, not a placing drawing: the bars are what's entered (or a typical default), checked only for how they're detailed; lengths out to out with the hooks in them, no bend deductions. The reinforcement is the structural engineer's.</p>`;
	document.body.append( card );
	card.querySelector( '.close' ).addEventListener( 'click', () => close() );
	card.querySelector( '.copy' ).addEventListener( 'click', () => copy() );
	card.querySelector( '.download' ).addEventListener( 'click', () => download() );
	window.addEventListener( 'keydown', e => {

		if ( ! shown || e.code !== 'Escape' || isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey ) return;
		e.preventDefault();
		e.stopImmediatePropagation();
		close();

	}, true );

	function open( what ) {

		shown = what;
		card.hidden = false;
		render();

	}

	function close() {

		shown = null;
		list = null;
		card.hidden = true;

	}

	// Worked out again (a pour changed); closed if what it shows is gone.
	function refresh() {

		if ( shown ) render();

	}

	function render() {

		list = listOf( shown );
		if ( ! list ) {

			close();
			return;

		}

		card.querySelector( '.title' ).textContent = list.title;
		card.querySelector( '.where' ).textContent = list.where ?? '';
		card.querySelector( '.table' ).innerHTML = list.rows.length ? tableHtml( list ) : '<p class="empty">No bars: plain concrete.</p>';

	}

	async function copy() {

		if ( ! list ) return;
		try {

			await navigator.clipboard.writeText( barListCsv( list.rows ) );
			toast( `Copied ${ list.rows.length } mark${ list.rows.length === 1 ? '' : 's' } as CSV: paste it into a spreadsheet.` );

		} catch {

			toast( 'The browser wouldn\'t let the list be copied: use Download CSV instead.' );

		}

	}

	function download() {

		if ( ! list ) return;
		const url = URL.createObjectURL( new Blob( [ barListCsv( list.rows ) ], { type: 'text/csv' } ) );
		const link = document.createElement( 'a' );
		link.href = url;
		link.download = `${ String( list.file ).replace( /[^\w.-]+/g, '-' ) }-bar-list.csv`;
		document.body.append( link );
		link.click();
		link.remove();
		setTimeout( () => URL.revokeObjectURL( url ), 1000 );

	}

	return {
		open,
		close,
		refresh,
		card,
		isOpen: () => !! shown,
		// For tests: the CSV the buttons give.
		csv: () => list ? barListCsv( list.rows ) : '',
	};

}

// The table: a row a mark, each with its data for the tests; then the mass by size and in all.
function tableHtml( { rows, totals, code } ) {

	const text = value => String( value ).replace( /[&<>"]/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } )[ c ] );
	const legs = row => {

		if ( row.shape === 'spiral' ) return `D ${ row.legs.D.toFixed( 3 ) }, pitch ${ Math.round( row.legs.pitch * 1000 ) } mm, ${ row.legs.turns } turns`;
		return [ 'A', 'B', 'C', 'D' ].filter( k => row.legs[ k ] !== undefined ).map( k => `${ k } ${ row.legs[ k ].toFixed( 3 ) }` ).join( ', ' );

	};
	const body = rows.map( row => `<tr data-mark="${ text( row.mark ) }" data-mass="${ row.mass }" data-count="${ row.count }">
		<td class="mark">${ text( row.mark ) }</td><td>${ text( row.size ) }</td><td class="n">${ row.count }</td>
		<td class="n">${ text( lengthText( row.length, code ) ) }</td><td>${ text( row.shape ) }${ row.code ? ` (${ text( row.code ) })` : '' }</td>
		<td class="legs">${ text( legs( row ) ) }</td><td class="n">${ row.mass.toFixed( 1 ) }</td><td class="what">${ text( row.where ) }</td></tr>` ).join( '' );
	const sizes = Object.entries( totals.bySize ).map( ( [ size, t ] ) => `<tr class="total" data-size="${ text( size ) }" data-kg="${ t.kg }">
		<td>${ text( size ) }</td><td></td><td class="n">${ t.count }</td><td class="n">${ t.metres.toFixed( 1 ) } m (${ Math.round( t.metres / 0.3048 ).toLocaleString( 'en-CA' ) } ft)</td><td colspan="2"></td><td class="n">${ t.kg.toFixed( 1 ) }</td><td></td></tr>` ).join( '' );
	return `<table>
		<thead><tr><th>Mark</th><th>Size</th><th class="n">No.</th><th class="n">Length</th><th>Shape</th><th>Legs (m, out to out)</th><th class="n">kg</th><th>Where</th></tr></thead>
		<tbody>${ body }</tbody>
		<tfoot>${ sizes }<tr class="total all" data-kg="${ totals.kg }"><td colspan="6">In all: ${ totals.kg.toFixed( 1 ) } kg (${ totals.lb.toLocaleString( 'en-CA' ) } lb)</td><td class="n">${ totals.kg.toFixed( 1 ) }</td><td></td></tr></tfoot>
	</table>`;

}
