// The library sidebar's ways round (sidebar.js makes its cards): links under the search, one per
// section (Tools, Sets, then each category), that show just that section, with the search
// narrowing it further, two rows of them until More shows them all; and a handle on its right edge that makes the sidebar wider or narrower,
// remembered in this browser. A wider sidebar fits more cards across (style.css).

const WIDTH_KEY = 'neptune-twin.library-width';
const DEFAULT_WIDTH = 300;
const MIN_WIDTH = 260;
const maxWidth = () => Math.max( MIN_WIDTH, Math.min( 1000, Math.round( window.innerWidth * 0.8 ) ) );

// Shorter names for the links, where the category's own is long; its full name is the tooltip.
const SHORT = {
	'Heavy equipment': 'Heavy equip.',
	'Material handling': 'Handling',
	'Concrete & batching': 'Concrete',
	'Site trailers & containers': 'Trailers',
	'Temporary covers': 'Covers',
	'Barriers & fencing': 'Barriers',
	'Traffic control': 'Traffic',
	'Site services': 'Services',
	'Power & air': 'Power',
	'Dewatering & water treatment': 'Dewatering',
	'Environmental & erosion control': 'Erosion',
	'Access & scaffolding': 'Scaffolding',
	'Landscaping & site context': 'Landscaping',
};

// cards: [ { card, item } ] with item.category ('Sets' for a set); tools: the same for the tools
// (category 'Tools'), more of which can be added later (then call filter()); toolCards: their element.
export function setUpLibraryNav( { root, list, search, cards, tools, toolCards } ) {

	let section = null; // null: every section

	const nav = document.createElement( 'nav' );
	nav.className = 'sections';
	nav.setAttribute( 'aria-label', 'Library sections' );
	const names = [ 'Tools', ...new Set( cards.map( ( { item } ) => item.category ) ) ];
	const links = new Map(); // name or null -> button
	for ( const name of [ null, ...names ] ) {

		const link = document.createElement( 'button' );
		link.type = 'button';
		link.textContent = name === null ? 'All' : SHORT[ name ] ?? name;
		link.title = name === null ? 'Show every section' : `Show just ${ name }`;
		link.dataset.section = name ?? '';
		link.addEventListener( 'click', () => {

			// The one showing again shows them all.
			section = name === section ? null : name;
			filter();
			list.scrollTop = 0;
			fit();

		} );
		links.set( name, link );
		nav.append( link );

	}

	// Two rows of links, and More for the rest; shown only when they don't all fit.
	const more = document.createElement( 'button' );
	more.type = 'button';
	more.className = 'more';
	const wrap = document.createElement( 'div' );
	wrap.className = 'sections-wrap';
	wrap.append( nav, more );
	search.after( wrap );
	let expanded = false;
	const fit = () => {

		nav.classList.toggle( 'collapsed', ! expanded );
		// A link focused in a hidden row can scroll the folded rows: back to the first two.
		if ( ! expanded ) nav.scrollTop = 0;
		more.hidden = ! expanded && nav.scrollHeight <= nav.clientHeight + 1;
		// The section showing, when its link is in a folded row, names itself on More.
		const active = links.get( section );
		const folded = ! expanded && section !== null && active.offsetTop - nav.offsetTop >= nav.clientHeight;
		more.textContent = expanded ? 'Fewer' : folded ? `${ active.textContent } ▾` : 'More';
		more.classList.toggle( 'naming', folded );
		more.setAttribute( 'aria-expanded', String( expanded ) );

	};
	nav.addEventListener( 'scroll', () => {

		if ( ! expanded ) nav.scrollTop = 0;

	} );
	more.addEventListener( 'click', () => {

		expanded = ! expanded;
		fit();

	} );

	// Said in place of the cards when the search matches none.
	const none = document.createElement( 'p' );
	none.className = 'no-match';
	none.setAttribute( 'role', 'status' );
	list.prepend( none );

	function filter() {

		const query = search.value.trim().toLowerCase();
		// Every word has to match somewhere, so "tridem dump" finds the tridem dump truck.
		const words = query.split( /\s+/ ).filter( Boolean );
		let found = 0;
		for ( const { card, item } of [ ...tools, ...cards ] ) {

			const text = `${ item.name } ${ item.category } ${ item.keywords ?? '' }`.toLowerCase();
			const inSection = section === null || item.category === section;
			card.hidden = ! inSection || ( words.length > 0 && ! words.every( word => text.includes( word ) ) );
			if ( ! card.hidden ) found ++;

		}

		none.hidden = found > 0;
		none.textContent = found > 0 ? '' : `Nothing${ section === null ? '' : ` in ${ section }` } matches “${ search.value.trim() }”.`;
		toolCards.hidden = tools.every( ( { card } ) => card.hidden );
		for ( const heading of list.querySelectorAll( 'h3' ) ) {

			let next = heading.nextElementSibling;
			let any = false;
			while ( next && next.tagName !== 'H3' ) {

				any ||= ! next.hidden;
				next = next.nextElementSibling;

			}

			heading.hidden = ! any;

		}

		for ( const [ name, link ] of links ) link.setAttribute( 'aria-pressed', String( name === section ) );

	}

	search.addEventListener( 'input', filter );
	filter();

	// --- the width ------------------------------------------------------------------------------

	const handle = document.createElement( 'div' );
	handle.className = 'resize';
	handle.setAttribute( 'role', 'separator' );
	handle.setAttribute( 'aria-orientation', 'vertical' );
	handle.setAttribute( 'aria-label', 'Library width' );
	handle.tabIndex = 0;
	handle.title = 'Drag to make the library wider or narrower; double-click for the usual width';
	root.append( handle );

	let width = DEFAULT_WIDTH;
	try {

		width = Number( localStorage.getItem( WIDTH_KEY ) ) || DEFAULT_WIDTH;

	} catch {

		// The usual width.

	}

	const setWidth = ( value, save = true ) => {

		width = Math.round( Math.min( maxWidth(), Math.max( MIN_WIDTH, value ) ) );
		root.style.width = `${ width }px`;
		handle.setAttribute( 'aria-valuenow', String( width ) );
		if ( ! root.hidden ) fit();
		if ( ! save ) return;
		try {

			localStorage.setItem( WIDTH_KEY, String( width ) );

		} catch {

			// Not remembered: it still applies now.

		}

	};

	setWidth( width, false );
	window.addEventListener( 'resize', () => setWidth( width, false ) );

	handle.addEventListener( 'pointerdown', e => {

		if ( e.button !== 0 ) return;
		e.preventDefault();
		handle.setPointerCapture( e.pointerId );
		const left = root.getBoundingClientRect().left;
		root.classList.add( 'resizing' );
		const move = ev => setWidth( ev.clientX - left, false );
		const up = () => {

			handle.removeEventListener( 'pointermove', move );
			handle.removeEventListener( 'pointerup', up );
			handle.removeEventListener( 'pointercancel', up );
			root.classList.remove( 'resizing' );
			setWidth( width );

		};
		handle.addEventListener( 'pointermove', move );
		handle.addEventListener( 'pointerup', up );
		handle.addEventListener( 'pointercancel', up );

	} );
	// Measured once the sidebar shows (hidden, nothing has a size).
	new MutationObserver( () => root.hidden || fit() ).observe( root, { attributes: true, attributeFilter: [ 'hidden' ] } );
	fit();
	handle.addEventListener( 'dblclick', () => setWidth( DEFAULT_WIDTH ) );
	handle.addEventListener( 'keydown', e => {

		const step = e.shiftKey ? 100 : 20;
		if ( e.key === 'ArrowRight' ) setWidth( width + step );
		else if ( e.key === 'ArrowLeft' ) setWidth( width - step );
		else return;
		e.preventDefault();
		e.stopPropagation();

	} );

	return { filter, get section() {

		return section;

	}, show( name ) {

		section = name;
		filter();

	} };

}
