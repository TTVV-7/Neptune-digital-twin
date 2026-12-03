// The MCP server's (mcp.js) record of a project's recent append-only changes, so get_project's
// indexes read at an older version still pass while every save since only appended (nothing removed,
// moved, edited or reordered). Kept in the layout's extras (which the editor's saves keep, as any
// extras it doesn't know): [ { v: the version it made, from: the version it was made over, n: the
// items before it } ], the newest last. A change that only appends adds one; any other change (or an
// editor save, which adds none) breaks the chain, so a version from before it no longer passes.
//
// No I/O: plain functions over a layout.

export const APPENDS = 'mcpAppends';
export const APPENDS_KEPT = 32;

// An item as compared for "unchanged": all but its id (given to one when something's set in it).
export function itemKey( item ) {

	if ( ! item || typeof item !== 'object' ) return JSON.stringify( item );
	const { id, ...rest } = item;
	return JSON.stringify( rest );

}

// Whether items (after a change) only add to those before it (their itemKeys).
export const onlyAppended = ( before, items ) => items.length >= before.length && before.every( ( key, i ) => itemKey( items[ i ] ) === key );

// The log as saved, or [] where there's none: each entry made over an earlier version, so the chain
// back always ends whatever's been saved there.
export function appendsOf( layout ) {

	const log = layout.extras?.[ APPENDS ];
	return Array.isArray( log ) ? log.filter( e => e && Number.isFinite( e.v ) && Number.isFinite( e.from ) && e.from < e.v ) : [];

}

// An append logged (the last APPENDS_KEPT kept), or (entry null) the log cleared.
export function logAppend( layout, entry ) {

	if ( entry ) ( layout.extras ??= {} )[ APPENDS ] = [ ...appendsOf( layout ), entry ].slice( - APPENDS_KEPT );
	else if ( layout.extras ) delete layout.extras[ APPENDS ];

}

// Whether indexes read at version `wanted` still hold at `current`: the same, or every save since it
// only appended.
export function onlyAppendedSince( layout, current, wanted ) {

	if ( wanted === current ) return true;
	const from = new Map( appendsOf( layout ).map( e => [ e.v, e.from ] ) );
	let at = current;
	while ( at > wanted && from.has( at ) ) at = from.get( at );
	return at === wanted;

}
