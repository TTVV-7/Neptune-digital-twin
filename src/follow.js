import { getKind } from './kinds.js';

// What follows what (kinds.js follows): anchor rods set in a pour, and columns and walls standing on
// a footing. The follower names its leader by id (params.on); a kind's followsKinds, where given,
// says which kinds of leader it follows (a column follows a footing, not existing work it stands on).
// It moves and turns with its leader, is deleted with it (sidebar.js), and is copied and pasted with
// it, linked to the copy (clipboard.js).

// The leader an entry (or a saved config) follows, found by id with find( id ), or null.
export function leaderOf( item, find ) {

	const kind = item?.kind ? getKind( item.kind ) : null;
	const id = item?.params ? kind?.follows?.( item.params ) : null;
	if ( ! id ) return null;
	const leader = find( id );
	if ( ! leader || leader === item ) return null;
	return ! kind.followsKinds || kind.followsKinds.includes( leader.kind ) ? leader : null;

}

// These items and all that follow them among `all` (followers of followers too), each once, the
// given ones first: [ { item, leader } ], leader null for the given ones.
export function withFollowers( items, all ) {

	const byId = new Map( all.filter( other => other.id ).map( other => [ other.id, other ] ) );
	const out = items.map( item => ( { item, leader: null } ) );
	const taken = new Set( items );
	for ( let i = 0; i < out.length; i ++ ) {

		const { item } = out[ i ];
		if ( ! item.id ) continue;
		for ( const other of all ) {

			if ( taken.has( other ) || other.params?.on !== item.id ) continue;
			if ( leaderOf( other, id => byId.get( id ) ) !== item ) continue;
			taken.add( other );
			out.push( { item: other, leader: item } );

		}

	}

	return out;

}

// In the editor: after a batch of changes, a follower whose leader moved or turned while it didn't is
// put back where it stood in its leader's frame; one moved itself (or with its leader, a selection of
// both) keeps where it now is, and one locked in the editor stays. An undone move of the leader takes
// its followers back too. A leader resized (its params changed as it moved: a side pushed out, which
// moves its middle, or that undone) leaves its followers where they stand. Leaders are dealt with
// before their followers, so a column's anchor rods follow it as it follows its footing.
export function setUpFollowing( models ) {

	const seen = new WeakMap(); // entry -> { east, north, heading, params }, as last seen
	const inFrame = new WeakMap(); // follower -> { leader, u, v, turn }
	const at = entry => ( { east: entry.state.east, north: entry.state.north, heading: entry.state.heading, params: entry.params } );
	const moved = ( was, entry ) => !! was && ( was.east !== entry.state.east || was.north !== entry.state.north || was.heading !== entry.state.heading );
	// (A change of params gives the entry new ones, models.setParams; the same again isn't one.)
	const resized = ( was, entry ) => !! was && was.params !== entry.params && JSON.stringify( was.params ) !== JSON.stringify( entry.params );
	const turn = ( e, n, degrees ) => {

		const a = degrees * Math.PI / 180;
		return [ e * Math.cos( a ) + n * Math.sin( a ), n * Math.cos( a ) - e * Math.sin( a ) ];

	};
	const round3 = v => Math.round( v * 1000 ) / 1000;

	let following = false;
	function follow() {

		following = false;
		const entries = models.entries.filter( e => ! e.placing );
		const byId = new Map( entries.filter( e => e.id ).map( e => [ e.id, e ] ) );
		const lead = entry => leaderOf( entry, id => byId.get( id ) );
		const depth = entry => {

			let d = 0;
			for ( let l = lead( entry ); l && d < 8; l = lead( l ) ) d ++;
			return d;

		};
		const pairs = entries.map( entry => [ entry, lead( entry ) ] ).filter( ( [ , leader ] ) => leader ).map( ( [ entry, leader ] ) => ( { entry, leader, depth: depth( entry ) } ) ).sort( ( a, b ) => a.depth - b.depth );
		for ( const { entry, leader } of pairs ) {

			const frame = inFrame.get( entry );
			if ( frame?.leader === leader && moved( seen.get( leader ), leader ) && ! resized( seen.get( leader ), leader ) && ! moved( seen.get( entry ), entry ) && ! entry.locked ) {

				const [ e, n ] = turn( frame.u, frame.v, leader.state.heading );
				entry.state.east = round3( leader.state.east + e );
				entry.state.north = round3( leader.state.north + n );
				entry.state.heading = ( ( leader.state.heading + frame.turn ) % 360 + 360 ) % 360;
				models.apply( entry );

			} else {

				const [ u, v ] = turn( entry.state.east - leader.state.east, entry.state.north - leader.state.north, - leader.state.heading );
				inFrame.set( entry, { leader, u, v, turn: entry.state.heading - leader.state.heading } );

			}

		}

		// Seen where they are now, once every follower has been dealt with.
		for ( const { entry, leader } of pairs ) {

			seen.set( entry, at( entry ) );
			seen.set( leader, at( leader ) );

		}

	}

	const later = () => {

		if ( following ) return;
		following = true;
		queueMicrotask( follow );

	};
	models.addEventListener( 'add', later );
	models.addEventListener( 'change', ( { entry } ) => {

		// Only a leader (it has an id) or a follower matters.
		if ( entry.id || getKind( entry.kind )?.follows ) later();

	} );
	return { follow };

}
