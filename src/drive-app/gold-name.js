// A supporter's name, in gold (since 2026-12-04: a ⭐ by it before), wherever others see it: the
// leaderboard, the challenges' boards, the names over cars, the friends list and its banners, and
// the pass sheet's own example. The gold, and its light sweeping across now and then, are
// supporter.css's .gold-name, the corner button's initial's (me.css) too.
//
// name: the player's, always text (it's someone else's); supporter: whether they have the pass;
// said: also say so to a screen reader, in words after the name it doesn't show (on a board's
// rows, where the ⭐ was "Supporter Pass" to one; in a sentence, "Ana is driving at...", it isn't,
// and the gold's title says it). Returns a <b>.
export function goldName( name, supporter, { said = false } = {} ) {

	const b = Object.assign( document.createElement( 'b' ), { textContent: name } );
	if ( ! supporter ) return b;
	b.classList.add( 'gold-name' );
	b.title = 'Supporter Pass';
	if ( said ) b.append( Object.assign( document.createElement( 'span' ), { className: 'sr-only', textContent: ' (Supporter Pass)' } ) );
	return b;

}
