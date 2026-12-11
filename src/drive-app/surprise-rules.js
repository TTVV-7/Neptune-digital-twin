import { EARTH, OFF_EARTH, WORLDS } from './worlds.js';

// Surprise me (panel.js): where its dice land. Mostly a spot on the world the globe's on, but now and
// then one on another world (the Moon, Mars, Vesta, Ceres; with the Supporter Pass, its worlds too),
// so a player who only ever drives the Earth finds out the rest are there. Once the Earth is out for
// the day (today's free drives or drop-ins used up), never the Earth: always another world, free to
// drive, so the dice keep them playing rather than land on the pass's sheet.

// How often the dice stay on this world when another's open too.
export const STAY = 0.7;

// The worlds Surprise me may send to: every world, less the pass's without the pass, less the Earth
// while it's out.
export function surpriseWorlds( { pro = false, earthOut = false } = {} ) {

	return [ EARTH, ...OFF_EARTH ].filter( id => ( pro || ! WORLDS[ id ].pass ) && ! ( id === EARTH && earthOut ) );

}

// A spot for the dice. here: the world the globe's on. spotsOf( world ): its start spots. pro: the
// Supporter Pass. earthOut: no more Earth today. last: the spot given last (never again straight
// after). random: Math.random's like. Null when there's nowhere at all.
export function pickSurprise( { here, spotsOf, pro = false, earthOut = false, last = null, random = Math.random } ) {

	const open = surpriseWorlds( { pro, earthOut } ).filter( id => spotsOf( id )?.length );
	if ( ! open.length ) return null;
	const others = open.filter( id => id !== here );
	const stay = open.includes( here ) && ( ! others.length || random() < STAY );
	const world = stay ? here : others[ Math.floor( random() * others.length ) ];
	const spots = spotsOf( world ).filter( spot => spot !== last );
	return spots.length ? spots[ Math.floor( random() * spots.length ) ] : spotsOf( world )[ 0 ];

}
