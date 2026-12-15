import { keepMove, keptDistance, keptList } from './precision.js';

// Kept distances, Revit's locked dimensions: an item can keep one of its sides (its own right, left,
// front or back) a distance from another item (entry.keep: [ { to: its id, side, distance } ],
// precision.js keptList, saved with it). When that other item moves or turns, the one keeping its
// distance moves straight out from that side so the distance is the same again (it doesn't turn).
// Moved by hand itself, it keeps the distance it's moved to. Locked, it stays.
//
// The clearance labels (clearance-view.js) lock and unlock them; MCP's edit_item sets them.
// split( entries ): their sides and everything else's (snap-view.js startMove).
export function setUpKeeping( models, { split } ) {

	// entry -> where it was when last seen (its east, north, heading and params, as a key).
	const seen = new WeakMap();
	const keyOf = entry => `${ entry.state.east },${ entry.state.north },${ entry.state.heading },${ JSON.stringify( entry.params ?? null ) }`;
	const changed = entry => seen.has( entry ) && seen.get( entry ) !== keyOf( entry );
	let queued = false;

	function solve() {

		queued = false;
		const entries = models.entries.filter( e => ! e.placing );
		const keepers = entries.filter( e => e.keep?.length );
		if ( ! keepers.length ) return;
		const byId = new Map( entries.filter( e => e.id ).map( e => [ e.id, e ] ) );
		const touched = new Set();
		for ( const entry of keepers ) {

			const selfMoved = changed( entry );
			for ( const kept of entry.keep ) {

				const target = byId.get( kept.to );
				if ( ! target || target === entry ) continue;
				touched.add( target );
				const targetMoved = changed( target );
				const { own, others } = split( [ entry ] );
				const theirs = { points: [], segments: others.segments.filter( s => s.ref === target ) };
				if ( selfMoved && ! targetMoved ) {

					// Moved by hand: it keeps its new distance (if there's one that way still).
					const now = keptDistance( own, theirs, entry.state.heading, kept.side );
					if ( now !== null ) kept.distance = Math.round( now * 1000 ) / 1000;
					continue;

				}

				if ( ! targetMoved || entry.locked ) continue;
				const delta = keepMove( own, theirs, entry.state.heading, kept );
				if ( ! delta || Math.hypot( delta[ 0 ], delta[ 1 ] ) < 1e-4 ) continue;
				entry.state.east = mm( entry.state.east + delta[ 0 ] );
				entry.state.north = mm( entry.state.north + delta[ 1 ] );
				models.apply( entry );

			}

		}

		for ( const entry of [ ...keepers, ...touched ] ) seen.set( entry, keyOf( entry ) );

	}

	const later = () => {

		if ( queued ) return;
		queued = true;
		queueMicrotask( solve );

	};
	for ( const type of [ 'add', 'change' ] ) models.addEventListener( type, later );

	// The distance kept from `target` on `side` of `entry`, or null.
	function keptOn( entry, side ) {

		return entry.keep?.find( k => k.side === side ) ?? null;

	}

	// Keep (or stop keeping) `side` of `entry` `distance` from `target`. Saved with it.
	function setKept( entry, side, target, distance ) {

		const rest = ( entry.keep ?? [] ).filter( k => k.side !== side );
		const next = target ? keptList( [ ...rest, { to: models.idOf( target ), side, distance } ] ) : rest;
		entry.keep = next.length ? next : null;
		seen.set( entry, keyOf( entry ) );
		if ( target ) seen.set( target, keyOf( target ) );
		models.dispatchEvent( { type: 'keep', entry } );

	}

	return { solve, keptOn, setKept };

}

function mm( v ) {

	return Math.round( v * 1000 ) / 1000 + 0;

}
