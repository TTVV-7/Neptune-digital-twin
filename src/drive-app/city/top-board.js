// City Drive's leaderboard on the screen while you drive (you.js): this week's best three, where you
// stand, and how many points it takes to pass the next driver up, by the run you're on. A press opens
// the whole board. On a phone, where there's no room, it's a chip with your place on it (you.css).
// The rows are the Worker's (/api/leaderboard, world=city): asked for as a drive starts, every EVERY
// ms of driving after that, and as a score of yours goes up. With no answer it just isn't there.

const EVERY = 120000;
export const TOP = 3;
// Fewer drivers than this in the week (a Monday morning), and it's all time's instead.
const ENOUGH = TOP;

const points = score => Math.round( score ).toLocaleString( 'en-CA' );

// The next to pass, from a board's answer ({ rows, me }) and the run's score so far: { name, more } or
// null with no one ahead. (Past the rows there are, the last of them is who to go for.)
export function nextUp( { rows, me }, score ) {

	const best = Math.max( score, me?.score ?? 0 );
	const ahead = rows.filter( row => row.rank !== me?.rank && row.score >= best );
	const next = ahead.at( - 1 );
	return next ? { name: next.name, more: Math.floor( next.score - best ) + 1 } : null;

}

// What's under the names.
export function chaseLine( board, score ) {

	if ( ! board.rows.length ) return 'No scores yet. Be the first!';
	const next = nextUp( board, score );
	return next ? `${ points( next.more ) } to pass ${ next.name }` : 'You\'re in front';

}

/**
 * @param button #ranks, hidden until there's a board
 * @param getBoard api.js's
 * @param playerId () => this browser's player's id, or null
 * @param nameTag ( name, supporter ) => the name as an element (gold-name.js)
 * @param onOpen ( period ) => void, the whole board
 */
export function createTopBoard( { button, getBoard, playerId, nameTag, onOpen } ) {

	const $ = selector => button.querySelector( selector );
	let board = null, period = 'week';
	let next = 0, asks = 0, said = '';

	async function refresh() {

		next = performance.now() + EVERY;
		const asking = ++ asks, id = playerId();
		let used = 'week';
		let answer = await getBoard( { period: used, world: 'city', id } );
		if ( answer.ok && answer.body.total < ENOUGH ) {

			const ever = await getBoard( { period: 'all', world: 'city', id } );
			if ( ever.ok ) [ answer, used ] = [ ever, 'all' ];

		}

		if ( asking !== asks || ! answer.ok ) return;
		board = answer.body;
		period = used;
		render();

	}

	function row( { rank, name, score, supporter }, own ) {

		const line = document.createElement( 'span' );
		line.className = own ? 'row me' : 'row';
		const who = Object.assign( document.createElement( 'span' ), { className: 'who' } );
		who.append( nameTag( name, supporter === true ) );
		line.append( Object.assign( document.createElement( 'i' ), { textContent: rank } ), who, Object.assign( document.createElement( 'b' ), { textContent: points( score ) } ) );
		return line;

	}

	function render() {

		const { rows, me } = board;
		const shown = rows.slice( 0, TOP ).map( one => row( one, one.rank === me?.rank ) );
		if ( me && me.rank > TOP ) shown.push( row( me, true ) );
		$( '.when' ).textContent = period === 'week' ? 'Top this week' : 'Top of all time';
		$( '.top' ).replaceChildren( ...shown );
		$( '.place' ).textContent = me ? `#${ me.rank }` : 'Top 20';
		button.hidden = false;

	}

	button.addEventListener( 'click', () => {

		button.blur();
		onOpen( period );

	} );

	return {
		refresh,
		// Every frame; score: the run's so far.
		update( driving, score ) {

			if ( ! driving ) return;
			if ( performance.now() >= next && ! document.hidden ) refresh();
			if ( ! board ) return;
			const line = chaseLine( board, score );
			if ( line !== said ) $( '.chase' ).textContent = said = line;

		},
	};

}
