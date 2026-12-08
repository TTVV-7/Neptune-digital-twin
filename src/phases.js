// Construction phases as plain data: the project's phases in order (each with a name: "Phase 1",
// "Demolition"...), and which of them each placed thing is in. No three.js and no page, so Node tests
// and the MCP server (worker/drive/mcp.js) can import it; layers.js is the Show panel that edits it
// and steps through it (B: Before, Phase 1, Phase 2 ... All).
//
// The state, as kept: { phases: [ { id, name } ] }, in order. Saved as the layout extra `phases`, the
// list itself ([ { id: 'p1', name: 'Phase 1' } ]), and left out altogether while there are none, so
// a layout from before saves byte for byte.
//
// A thing's phases are its config's `phases: { from, to }` (models.js), phase ids, saved only when it
// has some: from alone is from that phase on (to the last, whatever's added after it), to alone is
// up to that phase, and none at all (no key) is in every phase, as everything placed before phases
// were is. An id that isn't in the list is an open end, as if it weren't there. A range whose from
// comes after its to (the phases reordered since) is read the other way round.
//
// Which phase is shown is each viewer's own (layers.js, remembered in the browser); null is every
// phase at once (After).

export const MAX_PHASES = 30;
export const MAX_NAME = 60;

// A state with no phases.
export function emptyPhases() {

	return { phases: [] };

}

// A state from what was saved (or anything else): phases with unique ids and names, at most
// MAX_PHASES of them.
export function normalisePhases( data ) {

	const state = emptyPhases();
	const list = Array.isArray( data ) ? data : Array.isArray( data?.phases ) ? data.phases : [];
	const ids = new Set();
	for ( const phase of list ) {

		if ( state.phases.length >= MAX_PHASES ) break;
		if ( ! phase || typeof phase.id !== 'string' || ! phase.id || ids.has( phase.id ) ) continue;
		ids.add( phase.id );
		const name = uniqueName( state, cleanName( phase.name ) || `Phase ${ state.phases.length + 1 }` );
		state.phases.push( { id: phase.id, name } );

	}

	return state;

}

// The state as saved: the list, or null while there are none (no extra at all).
export function savePhases( state ) {

	return state.phases.length ? state.phases.map( ( { id, name } ) => ( { id, name } ) ) : null;

}

// The phase of that id, or null.
export function phaseById( state, id ) {

	return typeof id === 'string' ? state.phases.find( phase => phase.id === id ) ?? null : null;

}

// Where a phase is in the list (0 for the first), or -1.
export function phaseIndex( state, id ) {

	return typeof id === 'string' ? state.phases.findIndex( phase => phase.id === id ) : - 1;

}

// A new phase, after the others: "Phase n" (the first n not taken), unless a name is given. Returns
// { state, phase }, or { state, phase: null } when there are MAX_PHASES already; the state given
// isn't changed.
export function addPhase( state, { name } = {} ) {

	if ( state.phases.length >= MAX_PHASES ) return { state, phase: null };
	const taken = new Set( state.phases.map( phase => phase.id ) );
	let n = 1;
	while ( taken.has( `p${ n }` ) ) n ++;
	const names = new Set( state.phases.map( phase => phase.name ) );
	let number = state.phases.length + 1;
	while ( names.has( `Phase ${ number }` ) ) number ++;
	const phase = { id: `p${ n }`, name: uniqueName( state, cleanName( name ) || `Phase ${ number }` ) };
	return { state: { ...state, phases: [ ...state.phases, phase ] }, phase };

}

// A phase renamed; a name another phase has gets a number, an empty one leaves it as it was.
export function renamePhase( state, id, name ) {

	return { ...state, phases: state.phases.map( phase => phase.id === id ? { ...phase, name: uniqueName( state, cleanName( name ) || phase.name, id ) } : phase ) };

}

// A phase moved up (by -1) or down (by 1) the list, as far as it goes.
export function movePhase( state, id, by ) {

	const from = phaseIndex( state, id );
	if ( from < 0 ) return state;
	const to = Math.max( 0, Math.min( state.phases.length - 1, from + Math.round( by ) ) );
	if ( to === from ) return state;
	const phases = [ ...state.phases ];
	const [ phase ] = phases.splice( from, 1 );
	phases.splice( to, 0, phase );
	return { ...state, phases };

}

// A phase taken away. What was in it keeps the rest of its range: an end on it moves to the phase
// next to it inside the range (from to the one after, to to the one before), and a thing only in
// that phase goes to the one that takes its place (the next, or the one before when it was last).
// With no phases left, everything is in every phase again. `items`: [ { id, phases } ] (an item's id
// in the layout and its range). Returns { state, changed: [ { id, phases } ] } (the new range of
// each item whose range changed: null for none).
export function removePhase( state, id, items = [] ) {

	const at = phaseIndex( state, id );
	if ( at < 0 ) return { state, changed: [] };
	const next = { ...state, phases: state.phases.filter( phase => phase.id !== id ) };
	const after = state.phases[ at + 1 ]?.id ?? null;
	const before = state.phases[ at - 1 ]?.id ?? null;
	const changed = [];
	for ( const item of items ) {

		const range = normaliseRange( item.phases );
		if ( ! range || ( range.from !== id && range.to !== id ) ) continue;
		let out;
		if ( ! next.phases.length ) out = null;
		else if ( range.from === id && range.to === id ) {

			const instead = after ?? before;
			out = { from: instead, to: instead };

		} else if ( range.from === id ) {

			// Its range ran on past this one (or to the end): from the next. One that ran back
			// (from after to, reordered) keeps its other end and the one before.
			const [ a, b ] = rangeIndexes( range, state );
			out = { ...range, from: a <= b ? after ?? before : before ?? after };

		} else {

			const [ a, b ] = rangeIndexes( range, state );
			out = { ...range, to: a <= b ? before ?? after : after ?? before };

		}

		changed.push( { id: item.id, phases: normaliseRange( out ) } );

	}

	return { state: next, changed };

}

// A thing's range from what was saved (or anything else): { from?, to? } with ids that are strings,
// or null for every phase.
export function normaliseRange( range ) {

	if ( ! range || typeof range !== 'object' ) return null;
	const out = {};
	if ( typeof range.from === 'string' && range.from ) out.from = range.from;
	if ( typeof range.to === 'string' && range.to ) out.to = range.to;
	return Object.keys( out ).length ? out : null;

}

// The first and last phase a range takes in (indexes into the list, first <= last), reading an id
// that isn't there as an open end. [ 0, n - 1 ] for none.
export function rangeIndexes( range, state ) {

	const last = state.phases.length - 1;
	const r = normaliseRange( range );
	const from = r ? phaseIndex( state, r.from ) : - 1;
	const to = r ? phaseIndex( state, r.to ) : - 1;
	const a = from < 0 ? 0 : from;
	const b = to < 0 ? last : to;
	return a <= b ? [ a, b ] : [ b, a ];

}

// Whether a thing ({ phases }) is in the phase at `index` (0 for the first); null (or a project
// with no phases) is every phase at once, where everything is.
export function inPhase( item, state, index ) {

	if ( index === null || index === undefined || index < 0 || ! state.phases.length ) return true;
	if ( ! normaliseRange( item?.phases ) ) return true;
	const [ a, b ] = rangeIndexes( item.phases, state );
	return index >= a && index <= b;

}

// Whether a thing's range takes in every phase (as one with none does).
export function inEveryPhase( item, state ) {

	const [ a, b ] = rangeIndexes( item?.phases, state );
	return a === 0 && b === state.phases.length - 1;

}

// What's in each phase: { [ id ]: count } of `items` ([ { phases } ]).
export function phaseCounts( state, items ) {

	return Object.fromEntries( state.phases.map( ( phase, i ) => [ phase.id, items.filter( item => inPhase( item, state, i ) ).length ] ) );

}

// A range as words: "Phase 2", "Phase 1 to Phase 3", "all phases".
export function rangeText( range, state ) {

	if ( ! state.phases.length || ! normaliseRange( range ) ) return 'all phases';
	const [ a, b ] = rangeIndexes( range, state );
	const name = i => state.phases[ i ].name;
	return a === b ? name( a ) : `${ name( a ) } to ${ name( b ) }`;

}

// The phase a name (any case) or a number (1 for the first, as a number or a string) means, or null.
export function findPhase( state, value ) {

	if ( typeof value === 'number' || ( typeof value === 'string' && /^\s*\d+\s*$/.test( value ) ) ) {

		const n = Number( value );
		const byName = typeof value === 'string' ? state.phases.find( phase => phase.name.toLowerCase() === value.trim().toLowerCase() ) : null;
		return byName ?? state.phases[ n - 1 ] ?? null;

	}

	if ( typeof value !== 'string' ) return null;
	const want = value.trim().toLowerCase();
	return state.phases.find( phase => phase.name.toLowerCase() === want ) ?? null;

}

function cleanName( name ) {

	return typeof name === 'string' ? name.replace( /\s+/g, ' ' ).trim().slice( 0, MAX_NAME ) : '';

}

// `name`, or with " 2", " 3" ... after it if another phase (not `except`) has it.
function uniqueName( state, name, except = null ) {

	const taken = new Set( state.phases.filter( phase => phase.id !== except ).map( phase => phase.name ) );
	if ( ! taken.has( name ) ) return name;
	let n = 2;
	while ( taken.has( `${ name } ${ n }` ) ) n ++;
	return `${ name } ${ n }`;

}
